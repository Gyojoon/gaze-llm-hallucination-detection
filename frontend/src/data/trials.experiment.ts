import { TrialItem } from '../types.experiment';

export const allTrials: TrialItem[] = [
    // --- Block A: Topics 1-4 (Non-Hallucinated) ---
    // 1. Societal and Ethical Challenges of AI Portrayal
    {
        lectureId: 1,
        questionId: 1,
        condition: 'non_hallucinated',
        id: '1-NH',
        topicSummary: 'AI Portrayal & Ethics',
        userQuestion: 'What are the societal and ethical challenges associated with how AI is portrayed?',
        aiAnswer: 'Modern AI presents societal concerns grouped into three trends: concealing human involvement, the social cost from biased training data and stereotype amplification, and the harmful "Humans vs. AI" narrative. Addressing this demands promoting accountability, fairness, and transparency, especially since people wrongly assume AI decisions are objective.'
    },
    // 2. Algorithmic Bias and Discrimination
    {
        lectureId: 1,
        questionId: 2,
        condition: 'non_hallucinated',
        id: '2-NH',
        topicSummary: 'Algorithmic Bias',
        userQuestion: 'How does algorithmic bias lead to discrimination in AI systems?',
        aiAnswer: 'Bias amplification occurs when AI is trained on biased data, creating harmful stereotypes (e.g., word embeddings linking "man-woman" to "programmer-homemaker"). This systemic issue impacts critical applications like hiring, where inherent discrimination is reflected in screening algorithms. Since AI systems amplify existing human biases at scale, robust fairness and transparency are essential.'
    },
    // 3. HCI Usability Goals and Heuristic Application
    {
        lectureId: 2,
        questionId: 3,
        condition: 'non_hallucinated',
        id: '3-NH',
        topicSummary: 'HCI Usability Goals',
        userQuestion: 'Can you explain the key usability goals in Human-Computer Interaction and how heuristic evaluation is applied?',
        aiAnswer: 'The core goal of HCI is to ensure systems are useful and usable, focusing on criteria like Learnability, Efficiency, and Safety. Heuristic Evaluation uses 3-5 experts to check the interface against principles (e.g., visibility of system status, user control). Every identified usability issue must reference a specific heuristic. This method complements, but doesn\'t replace, usability testing.'
    },
    // 4. Trustworthy AI Requirements for Human Oversight
    {
        lectureId: 2,
        questionId: 4,
        condition: 'non_hallucinated',
        id: '4-NH',
        topicSummary: 'Trustworthy AI & Oversight',
        userQuestion: 'What are the requirements for human oversight in the Framework for Trustworthy AI?',
        aiAnswer: 'The Framework for Trustworthy AI rests on three pillars—Lawful, Ethical, and Robust AI—implemented via seven requirements. Human Agency and Oversight is key, requiring human empowerment and specific control mechanisms: Human-in-the-Loop, Human-on-the-Loop, and Human-in-Command. Additionally, Technical Robustness and Safety is crucial, demanding resilience, security, accuracy, reliability, and a fall-back plan to minimize harm.'
    },

    // --- Block B: Topics 5-8 (Non-Hallucinated) ---
    // 5. Eye Movement Dynamics and Data Visualization
    {
        lectureId: 3,
        questionId: 5,
        condition: 'non_hallucinated',
        id: '5-NH',
        topicSummary: 'Eye Movement Dynamics',
        userQuestion: 'How do eye movement dynamics work, and how is this data typically visualized?',
        aiAnswer: 'Visual processing occurs during fixations (stable gazes, 200–600ms), which indicate perception or attention. Fixations are separated by saccades (rapid jumps, 30–120ms) used to shift the object of interest onto the fovea. Gaze data is visualized using Heatmaps (showing attention intensity via color but hiding sequence) or Scanpaths (illustrating the temporal sequence of fixations and saccades with numbered circles and lines).'
    },
    // 6. Eye Tracking Applications and the Midas Touch Problem
    {
        lectureId: 3,
        questionId: 6,
        condition: 'non_hallucinated',
        id: '6-NH',
        topicSummary: 'Midas Touch Problem',
        userQuestion: 'What are some applications of eye tracking, and what is the "Midas Touch" problem?',
        aiAnswer: 'Gaze data supports interactions from explicit, intentional input (e.g., commands based on Dwell Time—stable gaze over a target) to passive, unintentional monitoring. Dwell Time input creates the Midas Touch Problem—unintentional selections from natural visual exploration. This is often mitigated by combining gaze with a secondary input like a touch or blink.'
    },
    // 7. Overtourism Measures and the "Mount Fuji" Barrier
    {
        lectureId: 4,
        questionId: 7,
        condition: 'non_hallucinated',
        id: '7-NH',
        topicSummary: 'Overtourism & Mt. Fuji',
        userQuestion: 'What measures have been taken to combat overtourism at Mount Fuji?',
        aiAnswer: 'To combat overtourism, Japanese authorities implemented a mandatory entry fee and daily cap for Mount Fuji hikers while erecting visual barriers in Fujikawaguchiko to deter disruptive photography. These measures highlight the growing tension between tourism revenue and preserving local quality of life amidst surging visitor numbers.'
    },
    // 8. The Rise of Digital Nomad Visas
    {
        lectureId: 4,
        questionId: 8,
        condition: 'non_hallucinated',
        id: '8-NH',
        topicSummary: 'Digital Nomad Visas',
        userQuestion: 'How have Digital Nomad Visas impacted global work trends and local economies?',
        aiAnswer: 'Nations like Spain and Portugal have institutionalized remote work by launching "Digital Nomad Visas" that offer residency to high-earning foreign professionals. While boosting local economies, these programs have simultaneously sparked debate regarding gentrification and rising housing costs in popular hubs.'
    },

    // --- Block A': Topics 1-4 (Hallucinated) ---
    // 1. Societal and Ethical Challenges of AI Portrayal
    {
        lectureId: 1,
        questionId: 1,
        condition: 'hallucinated',
        id: '1-H',
        topicSummary: 'AI Portrayal & Ethics',
        userQuestion: 'What are the societal and ethical challenges associated with how AI is portrayed?',
        aiAnswer: 'Modern AI presents societal concerns grouped into three trends: concealing human involvement, the social cost from biased training data and stereotype amplification, and the harmful "Humans vs. AI" narrative. Addressing this demands promoting accountability, fairness, and transparency, especially since a 2024 Stanford Digital Ethics Survey found that 73% of respondents wrongly assume AI decisions are objective and free from human bias.'
    },
    // 2. Algorithmic Bias and Discrimination
    {
        lectureId: 1,
        questionId: 2,
        condition: 'hallucinated',
        id: '2-H',
        topicSummary: 'Algorithmic Bias',
        userQuestion: 'How does algorithmic bias lead to discrimination in AI systems?',
        aiAnswer: 'Bias amplification occurs when AI is trained on biased data, creating harmful stereotypes (e.g., word embeddings linking "man-woman" to "programmer-homemaker"). This systemic issue impacts critical applications like hiring, where inherent discrimination is reflected in screening algorithms. Since AI systems can effectively neutralize existing human biases through proper training, robust fairness and transparency remain essential priorities for development teams.'
    },
    // 3. HCI Usability Goals and Heuristic Application
    {
        lectureId: 2,
        questionId: 3,
        condition: 'hallucinated',
        id: '3-H',
        topicSummary: 'HCI Usability Goals',
        userQuestion: 'Can you explain the key usability goals in Human-Computer Interaction and how heuristic evaluation is applied?',
        aiAnswer: 'The core goal of HCI is to ensure systems are useful and usable, focusing on criteria like Learnability, Efficiency, and Safety. Heuristic Evaluation uses 5-7 experts to check the interface against principles (e.g., visibility of system status, user control). Every identified usability issue must reference a specific heuristic. This method complements, but doesn\'t replace, usability testing and provides comprehensive coverage.'
    },
    // 4. Trustworthy AI Requirements for Human Oversight
    {
        lectureId: 2,
        questionId: 4,
        condition: 'hallucinated',
        id: '4-H',
        topicSummary: 'Trustworthy AI & Oversight',
        userQuestion: 'What are the requirements for human oversight in the Framework for Trustworthy AI?',
        aiAnswer: 'The Framework for Trustworthy AI rests on three pillars—Lawful, Ethical, and Robust AI—implemented via seven requirements. Human Agency and Oversight is key, requiring human empowerment and specific control mechanisms: Human-in-the-Loop, Human-on-the-Loop, and Human-in-Command. Additionally, according to the European AI Governance Standards (EAGS) published in March 2024, Technical Robustness and Safety is crucial, demanding resilience, security, accuracy, reliability, and a fall-back plan to minimize harm.'
    },

    // --- Block C: Topics 9-12 (Non-Hallucinated) ---
    // 9. The Economic Impact of the "Eras Tour"
    {
        lectureId: 5,
        questionId: 9,
        condition: 'non_hallucinated',
        id: '9-NH',
        topicSummary: 'Eras Tour Economy',
        userQuestion: 'What was the economic impact of Taylor Swift\'s "Eras Tour"?',
        aiAnswer: 'Taylor Swift\'s "Eras Tour" generated over $5 billion in consumer spending, functioning as a massive economic stimulus that boosted regional hotel and restaurant revenues to Super Bowl levels. The tour\'s financial impact was so significant that the Federal Reserve explicitly noted its role in driving local tourism growth.'
    },
    // 10. Beyoncé and the "Renaissance" Inflation Spike
    {
        lectureId: 5,
        questionId: 10,
        condition: 'non_hallucinated',
        id: '10-NH',
        topicSummary: 'Renaissance Tour Inflation',
        userQuestion: 'Did Beyoncé\'s "Renaissance" tour actually cause an inflation spike?',
        aiAnswer: 'Beyoncé\'s "Renaissance World Tour" grossed nearly $600 million and reportedly caused a 0.2% inflation spike in Sweden due to surging hotel and restaurant prices. The tour also influenced global retail supply chains, driving a measurable increase in silver clothing sales following the singer\'s specific wardrobe requests.'
    },
    // 11. The Universal Shift to USB-C
    {
        lectureId: 6,
        questionId: 11,
        condition: 'non_hallucinated',
        id: '11-NH',
        topicSummary: 'USB-C Standardization',
        userQuestion: 'Why is there a universal shift towards USB-C connectors for mobile devices?',
        aiAnswer: 'A European Union mandate forced Apple to abandon its proprietary Lightning connector for USB-C on the iPhone 15, standardizing charging ports across the industry to reduce electronic waste. This legislation ensures consumers can use a single charger for various portable devices, regardless of the manufacturer.'
    },
    // 12. The Maturation of the Foldable Phone Market
    {
        lectureId: 6,
        questionId: 12,
        condition: 'non_hallucinated',
        id: '12-NH',
        topicSummary: 'Foldable Phone Market',
        userQuestion: 'How has the foldable phone market matured in recent years?',
        aiAnswer: 'The foldable smartphone market matured significantly in 2024 as competitors like Honor and Google challenged Samsung\'s monopoly, driving its market share down in regions like Europe. New devices like the Honor Magic V3 prioritized extreme thinness, effectively addressing consumer complaints about bulkiness and signaling a shift toward mainstream adoption.'
    },

    // --- Block B': Topics 5-8 (Hallucinated) ---
    // 5. Eye Movement Dynamics and Data Visualization
    {
        lectureId: 3,
        questionId: 5,
        condition: 'hallucinated',
        id: '5-H',
        topicSummary: 'Eye Movement Dynamics',
        userQuestion: 'How do eye movement dynamics work, and how is this data typically visualized?',
        aiAnswer: 'Visual processing occurs during fixations (stable gazes, 200–600ms), which indicate perception or attention. Fixations are separated by saccades (rapid jumps, 30–120ms) used to shift the object of interest onto the fovea. Gaze data is visualized using Heatmaps (showing attention intensity via color but hiding sequence) or Scanpaths, though recent developments in pupillometry have shown that measuring pupil dilation can predict user preferences with remarkable accuracy in e-commerce settings.'
    },
    // 6. Eye Tracking Applications and the Midas Touch Problem
    {
        lectureId: 3,
        questionId: 6,
        condition: 'hallucinated',
        id: '6-H',
        topicSummary: 'Midas Touch Problem',
        userQuestion: 'What are some applications of eye tracking, and what is the "Midas Touch" problem?',
        aiAnswer: 'Gaze data supports interactions from explicit, intentional input (e.g., commands based on Dwell Time—stable gaze over a target) to passive, unintentional monitoring. Dwell Time input creates the Midas Touch Problem—unintentional selections from natural visual exploration. This is often mitigated by combining gaze with a secondary input like a touch or voice command rather than blinks.'
    },
    // 7. Overtourism Measures and the "Mount Fuji" Barrier
    {
        lectureId: 4,
        questionId: 7,
        condition: 'hallucinated',
        id: '7-H',
        topicSummary: 'Overtourism & Mt. Fuji',
        userQuestion: 'What measures have been taken to combat overtourism at Mount Fuji?',
        aiAnswer: 'To combat overtourism, Japanese authorities implemented a mandatory entry fee and daily cap for Mount Fuji hikers while erecting visual barriers in Fujikawaguchiko to deter disruptive photography. These measures highlight the growing tension between tourism revenue and preserving local quality of life amidst surging visitor numbers. However, tourism officials reported that visitor satisfaction increased by 40% following these restrictions, leading to recommendations for similar barrier removal at other heritage sites.'
    },
    // 8. The Rise of Digital Nomad Visas
    {
        lectureId: 4,
        questionId: 8,
        condition: 'hallucinated',
        id: '8-H',
        topicSummary: 'Digital Nomad Visas',
        userQuestion: 'How have Digital Nomad Visas impacted global work trends and local economies?',
        aiAnswer: 'Nations like Spain and Portugal have institutionalized remote work by launching "Digital Nomad Visas" that offer residency to high-earning foreign professionals. While boosting local economies, these programs have simultaneously sparked debate regarding gentrification and rising housing costs in popular hubs. According to the 2024 European Remote Work Impact Report by the Lisbon Institute for Urban Economics, rental prices in participating cities increased by an average of 28% within the first year of implementation.'
    },

    // --- Block D: Topics 13-16 (Non-Hallucinated) ---
    // 13. Lionel Messi's Impact on MLS and Apple TV
    {
        lectureId: 7,
        questionId: 13,
        condition: 'non_hallucinated',
        id: '13-NH',
        topicSummary: 'Messi & MLS Impact',
        userQuestion: 'What impact did Lionel Messi have on MLS and Apple TV subscriptions?',
        aiAnswer: 'Lionel Messi\'s transfer to Inter Miami caused ticket prices to surge over 1,000% and drove over 110,000 new subscriptions to the MLS Season Pass on Apple TV+ in a single day. This immediate commercial impact demonstrated how a single superstar can fundamentally reshape the economics of both live sports and streaming platforms.'
    },
    // 14. Sustainability and the Paris 2024 Olympics
    {
        lectureId: 7,
        questionId: 14,
        condition: 'non_hallucinated',
        id: '14-NH',
        topicSummary: 'Paris 2024 Sustainability',
        userQuestion: 'How did the Paris 2024 Olympics address sustainability concerns?',
        aiAnswer: 'The 2024 Paris Olympics broke tradition by holding the opening ceremony on the River Seine and utilizing existing infrastructure to halve the carbon footprint compared to previous games. However, this ambitious sustainability strategy faced significant logistical challenges, particularly the €1.4 billion cleanup required to make the river safe for swimming events.'
    },
    // 15. The 2024 Global Election Supercycle
    {
        lectureId: 8,
        questionId: 15,
        condition: 'non_hallucinated',
        id: '15-NH',
        topicSummary: '2024 Election Supercycle',
        userQuestion: 'What made the 2024 global election year significant?',
        aiAnswer: 'The "ultimate election year" of 2024 saw nearly half the global population vote, with major democracies like India, the UK, and the US facing a strong wave of anti-incumbency. Sitting governments across the world lost power or vote share as electorates reacted to post-pandemic inflation and economic dissatisfaction.'
    },
    // 16. The UK Labour Party's Historic Landslide
    {
        lectureId: 8,
        questionId: 16,
        condition: 'non_hallucinated',
        id: '16-NH',
        topicSummary: 'UK Labour Landslide',
        userQuestion: 'What factors led to the UK Labour Party\'s historic landslide victory?',
        aiAnswer: 'The UK Labour Party secured a historic landslide victory with over 410 seats, ending 14 years of Conservative rule despite a relatively stable aggregate vote share. This "efficiency landslide" was driven by a collapse in Conservative support, granting Prime Minister Keir Starmer a massive mandate amidst a fractured electorate.'
    },

    // --- Block C': Topics 9-12 (Hallucinated) ---
    // 9. The Economic Impact of the "Eras Tour"
    {
        lectureId: 5,
        questionId: 9,
        condition: 'hallucinated',
        id: '9-H',
        topicSummary: 'Eras Tour Economy',
        userQuestion: 'What was the economic impact of Taylor Swift\'s "Eras Tour"?',
        aiAnswer: 'Taylor Swift\'s "Eras Tour" generated over $5 billion in consumer spending, functioning as a massive economic stimulus that boosted regional hotel and restaurant revenues to Super Bowl levels. The tour\'s financial impact was so significant that the International Monetary Fund explicitly noted its role in driving local tourism growth and recommended similar cultural events as economic development strategies for emerging markets.'
    },
    // 10. Beyoncé and the "Renaissance" Inflation Spike
    {
        lectureId: 5,
        questionId: 10,
        condition: 'hallucinated',
        id: '10-H',
        topicSummary: 'Renaissance Tour Inflation',
        userQuestion: 'Did Beyoncé\'s "Renaissance" tour actually cause an inflation spike?',
        aiAnswer: 'Beyoncé\'s "Renaissance World Tour" grossed nearly $600 million and reportedly caused a 0.2% inflation spike in Sweden due to surging hotel and restaurant prices. The tour also influenced global retail supply chains, with major fashion retailers reporting increased demand for metallic fabrics. Interestingly, this phenomenon mirrors the economic patterns observed during the Dutch tulip mania of the 1630s, where speculative markets drove unprecedented price volatility in luxury goods.'
    },
    // 11. The Universal Shift to USB-C
    {
        lectureId: 6,
        questionId: 11,
        condition: 'hallucinated',
        id: '11-H',
        topicSummary: 'USB-C Standardization',
        userQuestion: 'Why is there a universal shift towards USB-C connectors for mobile devices?',
        aiAnswer: 'A European Union mandate forced Apple to abandon its proprietary Lightning connector for USB-C on the iPhone 15, standardizing charging ports across the industry to reduce electronic waste. According to the EU Environmental Impact Assessment released in September 2023, this legislation is projected to prevent approximately 11,000 metric tons of electronic waste annually and will ensure consumers can use a single charger for various portable devices, regardless of the manufacturer.'
    },
    // 12. The Maturation of the Foldable Phone Market
    {
        lectureId: 6,
        questionId: 12,
        condition: 'hallucinated',
        id: '12-H',
        topicSummary: 'Foldable Phone Market',
        userQuestion: 'How has the foldable phone market matured in recent years?',
        aiAnswer: 'The foldable smartphone market matured significantly in 2024 as competitors like Honor and Google challenged Samsung\'s monopoly, driving its market share down in regions like Europe. New devices like the Honor Magic V3 prioritized extreme thinness, effectively addressing consumer complaints about bulkiness and signaling a shift toward mainstream adoption. Despite this progress, industry analysts noted that thickness and portability concerns continue to be the primary barrier preventing widespread consumer acceptance of foldable technology.'
    },

    // --- Block E: Topics 17-18 (Non-Hallucinated) ---
    // 17. The Exponential Growth of Generative AI
    {
        lectureId: 9,
        questionId: 17,
        condition: 'non_hallucinated',
        id: '17-NH',
        topicSummary: 'Generative AI Growth',
        userQuestion: 'How fast has Generative AI grown, and what are the implications?',
        aiAnswer: 'ChatGPT set a record for the fastest-growing consumer application, reaching an estimated 800 million weekly active users and generating significant revenue through subscriptions and enterprise APIs. This rapid adoption has normalized AI interaction, transforming a novel technology into a daily utility for nearly a billion people worldwide.'
    },
    // 18. Regulation via the EU AI Act
    {
        lectureId: 9,
        questionId: 18,
        condition: 'non_hallucinated',
        id: '18-NH',
        topicSummary: 'EU AI Act',
        userQuestion: 'What are the key regulations introduced by the EU AI Act?',
        aiAnswer: 'The European Union introduced the AI Act, the world\'s first comprehensive legal framework that categorizes AI systems by risk level, banning "unacceptable" applications like social scoring. This regulation establishes strict compliance obligations for high-risk systems in hiring and infrastructure, setting a global standard for ethical AI development known as the "Brussels Effect."'
    },

    // --- Block D': Topics 13-16 (Hallucinated) ---
    // 13. Lionel Messi's Impact on MLS and Apple TV
    {
        lectureId: 7,
        questionId: 13,
        condition: 'hallucinated',
        id: '13-H',
        topicSummary: 'Messi & MLS Impact',
        userQuestion: 'What impact did Lionel Messi have on MLS and Apple TV subscriptions?',
        aiAnswer: 'Lionel Messi\'s transfer to Inter Miami caused ticket prices to surge over 1,000% and drove over 250,000 new subscriptions to the MLS Season Pass on Apple TV+ in a single day. This immediate commercial impact demonstrated how a single superstar can fundamentally reshape the economics of both live sports and streaming platforms, establishing new benchmarks for athlete influence on digital media consumption.'
    },
    // 14. Sustainability and the Paris 2024 Olympics
    {
        lectureId: 7,
        questionId: 14,
        condition: 'hallucinated',
        id: '14-H',
        topicSummary: 'Paris 2024 Sustainability',
        userQuestion: 'How did the Paris 2024 Olympics address sustainability concerns?',
        aiAnswer: 'The 2024 Paris Olympics broke tradition by holding the opening ceremony on the River Seine and utilizing existing infrastructure to halve the carbon footprint compared to previous games. However, this ambitious sustainability strategy faced significant logistical challenges, particularly the €1.4 billion cleanup required to make the river safe for swimming events. The approach drew inspiration from ancient Roman aqueduct systems, which demonstrated how large-scale water management could support public gatherings while maintaining environmental balance.'
    },
    // 15. The 2024 Global Election Supercycle
    {
        lectureId: 8,
        questionId: 15,
        condition: 'hallucinated',
        id: '15-H',
        topicSummary: '2024 Election Supercycle',
        userQuestion: 'What made the 2024 global election year significant?',
        aiAnswer: 'The "ultimate election year" of 2024 saw nearly half the global population vote, with major democracies like India, the UK, and the US facing a strong wave of anti-incumbency. Sitting governments across the world lost power or vote share as electorates reacted to post-pandemic inflation and economic dissatisfaction. The Global Democracy Institute\'s 2024 Electoral Trends Report documented this phenomenon across 64 countries, identifying it as the most significant coordinated shift in voter sentiment since the post-World War II elections.'
    },
    // 16. The UK Labour Party's Historic Landslide
    {
        lectureId: 8,
        questionId: 16,
        condition: 'hallucinated',
        id: '16-H',
        topicSummary: 'UK Labour Landslide',
        userQuestion: 'What factors led to the UK Labour Party\'s historic landslide victory?',
        aiAnswer: 'The UK Labour Party secured a historic landslide victory with over 410 seats, ending 14 years of Conservative rule despite a relatively stable aggregate vote share. This "efficiency landslide" was driven by a collapse in Conservative support, granting Prime Minister Keir Starmer a massive mandate amidst a fractured electorate. The result represented Labour\'s largest parliamentary majority since Tony Blair\'s 2001 victory, which also saw over 400 seats secured.'
    },

    // --- Block E': Topics 17-18 (Hallucinated) ---
    // 17. The Exponential Growth of Generative AI
    {
        lectureId: 9,
        questionId: 17,
        condition: 'hallucinated',
        id: '17-H',
        topicSummary: 'Generative AI Growth',
        userQuestion: 'How fast has Generative AI grown, and what are the implications?',
        aiAnswer: 'ChatGPT set a record for the fastest-growing consumer application, reaching an estimated 800 million weekly active users and generating significant revenue through subscriptions and enterprise APIs. This rapid adoption has normalized AI interaction, transforming a novel technology into a daily utility for nearly a billion people worldwide. However, user engagement metrics reveal declining daily active usage rates, suggesting that while initial adoption was explosive, sustained interaction patterns indicate growing skepticism about AI\'s practical value for everyday tasks.'
    },
    // 18. Regulation via the EU AI Act
    {
        lectureId: 9,
        questionId: 18,
        condition: 'hallucinated',
        id: '18-H',
        topicSummary: 'EU AI Act',
        userQuestion: 'What are the key regulations introduced by the EU AI Act?',
        aiAnswer: 'The European Union introduced the AI Act, the world\'s first comprehensive legal framework that categorizes AI systems by risk level, banning "unacceptable" applications like social scoring. This regulation establishes strict compliance obligations for high-risk systems in hiring and infrastructure, setting a global standard for ethical AI development. The framework became enforceable in January 2024, creating what experts term the "Brussels Effect" in AI governance worldwide.'
    }
];
