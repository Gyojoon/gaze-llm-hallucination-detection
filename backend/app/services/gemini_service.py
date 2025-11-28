import json
import re
from google import genai
from google.genai.types import (
    GenerateContentConfig,
    GoogleSearch,
    Tool,
)
from app.models.schemas import RetrievedSource, VerifySpanResponse
from app.config.settings import (
    GEMINI_API_KEY,
    GEMINI_MODEL_NAME,
    VERIFICATION_SOURCE_COUNT,
    VERIFICATION_PROMPT_TEMPLATE,
    SAMPLE_TEXT,
    MOCK_LLM_RESPONSE
)

import logging
logger = logging.getLogger(__name__)


class GeminiService:
    def __init__(self):
        self.verification_cache = {}
        if GEMINI_API_KEY:
            self.client = genai.Client(api_key=GEMINI_API_KEY)
        else:
            self.client = None
            logger.warning("GEMINI_API_KEY not set.")

    async def generate_text(self, prompt: str) -> str:
        if MOCK_LLM_RESPONSE:
            logger.info("Returning mock text for testing.")
            return SAMPLE_TEXT
            
        if not self.client:
            logger.error("Gemini client not initialized but MOCK_LLM_RESPONSE is False.")
            return "Error: Gemini API key not configured."

        try:
            # Construct a detailed prompt from the topic
            full_prompt = f"""Generate a short informative paragraph (about 150-200 words) about {prompt}.
The paragraph should contain some factual information that could be verified.
Include specific details, statistics, or claims that can be fact-checked.
Write in an engaging, informative style suitable for a general audience."""

            logger.info(f"Generating text with Gemini for topic: {prompt}")
            response = self.client.models.generate_content(
                model=GEMINI_MODEL_NAME,
                contents=full_prompt
            )
            return response.text
        except Exception as e:
            logger.error(f"Error generating text: {e}")
            return f"Error generating text: {str(e)}"

    def _extract_json(self, text: str) -> dict:
        """Extracts JSON from a string."""
        # Clean markdown
        clean_text = re.sub(r'^```(?:json)?\s*', '', text.strip(), flags=re.MULTILINE)
        clean_text = re.sub(r'\s*```$', '', clean_text.strip(), flags=re.MULTILINE)
        
        # Find start of JSON
        start_idx = clean_text.find('{')
        if start_idx != -1:
            try:
                obj, _ = json.JSONDecoder().raw_decode(clean_text[start_idx:])
                return obj
            except json.JSONDecodeError:
                pass
        
        # Fallback: Try to find the largest {...} block
        match = re.search(r'\{.*\}', clean_text, re.DOTALL)
        if match:
            try:
                return json.loads(match.group(0))
            except:
                pass
                
        raise ValueError("Could not extract JSON from response")

    async def verify_span(self, span_text: str, context: str) -> VerifySpanResponse:
        # Check cache
        if span_text in self.verification_cache:
            logger.info(f"Returning cached verification result for span: '{span_text}'")
            return self.verification_cache[span_text]

        if not self.client:
            return VerifySpanResponse(
                verdict="Unclear (Mock)",
                sources=[
                    RetrievedSource(title="Mock Source", url="http://example.com", snippet="This is a mock source.", score=0.9)
                ]
            )

        prompt = VERIFICATION_PROMPT_TEMPLATE.format(
            context=context, 
            span_text=span_text,
            source_count=VERIFICATION_SOURCE_COUNT
        )
        
        try:
            logger.info("Sending verification request to Gemini with Google Search tool.")
            response = self.client.models.generate_content(
                model=GEMINI_MODEL_NAME,
                contents=prompt,
                config=GenerateContentConfig(
                    tools=[Tool(google_search=GoogleSearch())],
                ),
            )
            
            data = self._extract_json(response.text)
            
            # Extract sources and search entry point
            sources, search_entry_point = self._extract_grounding_info(response, data)
            
            result = VerifySpanResponse(
                verdict=data.get("verdict", "Unclear"),
                explanation=data.get("explanation"),
                searchEntryPoint=search_entry_point,
                sources=sources[:3]
            )
            
            self.verification_cache[span_text] = result
            return result
                
        except Exception as e:
            logger.error(f"Gemini verification error: {e}", exc_info=True)
            return VerifySpanResponse(verdict=f"Error: {str(e)}", sources=[])

    def _extract_grounding_info(self, response, data):
        """Extracts sources and search entry point from response."""
        sources = []
        search_entry_point = None
        
        # From grounding metadata
        if response.candidates and response.candidates[0].grounding_metadata:
            metadata = response.candidates[0].grounding_metadata
            
            # Extract search entry point
            if metadata.search_entry_point and metadata.search_entry_point.rendered_content:
                search_entry_point = metadata.search_entry_point.rendered_content
            
            if metadata.grounding_chunks:
                for chunk in metadata.grounding_chunks:
                    if chunk.web:
                        sources.append(RetrievedSource(
                            title=chunk.web.title or "Google Search Result",
                            url=chunk.web.uri or "#",
                            snippet="Source used for grounding", 
                            score=1.0
                        ))
        
        # Merge with JSON sources to get better snippets if available
        json_sources = data.get("sources", [])
        merged_sources = []
        
        for g_source in sources:
            # Try to find matching source in JSON to get better snippet
            best_match = None
            for j_source in json_sources:
                if j_source.get("url") == g_source.url:
                    best_match = j_source
                    break
            
            if best_match:
                merged_sources.append(RetrievedSource(
                    title=best_match.get("title") or g_source.title,
                    url=g_source.url,
                    snippet=best_match.get("snippet") or g_source.snippet,
                    score=best_match.get("score", g_source.score)
                ))
            else:
                merged_sources.append(g_source)

        # If no grounding metadata sources, fallback to JSON sources
        if not merged_sources and json_sources:
            for src in json_sources:
                merged_sources.append(RetrievedSource(
                    title=src.get("title", "Unknown Source"),
                    url=src.get("url", "#"),
                    snippet=src.get("snippet", "No snippet available"),
                    score=src.get("score", 0.8)
                ))

        # Deduplicate
        unique_sources = []
        seen_urls = set()
        for s in merged_sources:
            if s.url not in seen_urls and s.url != "#":
                unique_sources.append(s)
                seen_urls.add(s.url)
        
        return unique_sources, search_entry_point

gemini_service = GeminiService()
