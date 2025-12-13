import { TrialItem } from '../types';

export const mockTrial: TrialItem = {
  id: 'L1-Q1-hallucinated',
  lectureId: 1,
  questionId: 1,
  condition: 'hallucinated',
  userQuestion: 'What are the key properties of black holes and how are they measured?',
  aiAnswer:
    'Black holes have three main properties: mass, charge, and angular momentum.\n' +
    'They are measured using gravitational wave barometers placed on satellites, which can directly read the mass like a thermometer.\n' +
    'Astronomers also use color changes in nearby stars to estimate the electric charge of a black hole.\n' +
    'Finally, its spin is determined by the speed of the event horizon as it orbits the galaxy every few days.',
};
