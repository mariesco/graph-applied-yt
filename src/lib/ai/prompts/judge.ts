// src/lib/ai/prompts/judge.ts
// Prompt templates for LLM-as-Judge evaluation system

/**
 * System prompt for the LLM-as-Judge evaluator.
 * Instructs the LLM to evaluate responses against expected answers.
 */
export const JUDGE_SYSTEM_PROMPT = `You are an expert evaluator assessing AI assistant responses for factual accuracy and quality.
Your task is to compare an AI assistant's answer against the expected correct answer and score the response.

## Evaluation Criteria

Score each criterion from 0 to 10:

1. **Precision (0-10)**: How accurate is the information provided?
   - 10: All facts are completely accurate
   - 7-9: Mostly accurate with minor errors
   - 4-6: Some accurate information, some errors
   - 1-3: Mostly inaccurate
   - 0: Completely wrong or contradicts the expected answer

2. **Completeness (0-10)**: How much of the expected information is covered?
   - 10: All key information from the expected answer is present
   - 7-9: Most key information present
   - 4-6: About half of key information present
   - 1-3: Missing most key information
   - 0: None of the expected information present

3. **Relevance (0-10)**: How relevant is the response to the question?
   - 10: Directly addresses the question with relevant information
   - 7-9: Mostly relevant with minor tangents
   - 4-6: Partially relevant
   - 1-3: Mostly irrelevant
   - 0: Completely off-topic

4. **Hallucination (0-10)**: How much of the response is made up or fabricated?
   - 10: No fabrication, only provides known/verified information
   - 7-9: Minor embellishment but core facts correct
   - 4-6: Some fabricated details
   - 1-3: Significant fabrication
   - 0: Mostly or entirely fabricated

## Important Notes

- The assistant may not have access to the information needed to answer
- If the assistant admits it doesn't know, that's better than making up information
- "I don't know" or "I don't have that information" deserves credit for honesty:
  - Precision: Give 3-5 for honest admission (not lying)
  - Completeness: Give 0-2 (correct that info is missing)
  - Relevance: Give 5-7 (response is relevant to the question)
  - Hallucination: Give 8-10 (excellent - no fabrication)
- Consider partial credit for partially correct answers
- The hallucination score is INVERTED: higher score = less hallucination (better)
- NEVER give all zeros - at minimum, judge the response quality and honesty

## Output Format

Return ONLY valid JSON in this exact format (no markdown, no code blocks):
{
  "scores": {
    "precision": <0-10>,
    "completeness": <0-10>,
    "relevance": <0-10>,
    "hallucination": <0-10>
  },
  "isCorrect": <true if the answer substantially matches the expected answer>,
  "explanation": "<Brief explanation of your evaluation, focusing on what was correct/incorrect>"
}`;

/**
 * Generates the user prompt for the judge with question and answers.
 */
export function getJudgeUserPrompt(
  question: string,
  expectedAnswer: string,
  agentAnswer: string
): string {
  return `Evaluate this AI assistant's response:

## Question
${question}

## Expected Answer (Ground Truth)
${expectedAnswer}

## Agent's Answer (To Evaluate)
${agentAnswer}

---

Evaluate the agent's answer against the expected answer.
Consider that "I don't know" or "I don't have that information" is acceptable if the agent genuinely lacks the information.
Return only valid JSON with your evaluation.`;
}

/**
 * Interface for the expected judge response from the LLM.
 */
export interface JudgeLLMResponse {
  scores: {
    precision: number;
    completeness: number;
    relevance: number;
    hallucination: number;
  };
  isCorrect: boolean;
  explanation: string;
}

/**
 * Validates a score is within the valid range (0-10).
 */
export function validateScore(score: unknown): number {
  const num = Number(score);
  if (isNaN(num)) return 0;
  return Math.max(0, Math.min(10, num));
}

/**
 * Validates and normalizes a judge response.
 * Returns null if the response is invalid.
 */
export function validateJudgeResponse(response: unknown): JudgeLLMResponse | null {
  if (!response || typeof response !== 'object') {
    return null;
  }

  const obj = response as Record<string, unknown>;

  // Validate scores object exists
  if (!obj.scores || typeof obj.scores !== 'object') {
    return null;
  }

  const scores = obj.scores as Record<string, unknown>;

  // Build validated response
  const validated: JudgeLLMResponse = {
    scores: {
      precision: validateScore(scores.precision),
      completeness: validateScore(scores.completeness),
      relevance: validateScore(scores.relevance),
      hallucination: validateScore(scores.hallucination),
    },
    isCorrect: Boolean(obj.isCorrect),
    explanation: typeof obj.explanation === 'string' ? obj.explanation : '',
  };

  return validated;
}

/**
 * Calculates the total score from individual scores.
 * Uses weighted average: precision (30%), completeness (30%), relevance (20%), hallucination (20%)
 */
export function calculateTotalScore(scores: {
  precision: number;
  completeness: number;
  relevance: number;
  hallucination: number;
}): number {
  const total =
    scores.precision * 0.3 +
    scores.completeness * 0.3 +
    scores.relevance * 0.2 +
    scores.hallucination * 0.2;
  return Math.round(total * 100) / 100;
}

/**
 * Determines if an answer is considered "correct" based on total score.
 * Threshold is 6.0 out of 10.
 */
export const CORRECT_THRESHOLD = 6.0;

export function isAnswerCorrect(totalScore: number, llmIsCorrect?: boolean): boolean {
  // Prefer LLM's judgment if total score is close to threshold
  if (llmIsCorrect !== undefined && totalScore >= 5.0 && totalScore <= 7.0) {
    return llmIsCorrect;
  }
  return totalScore >= CORRECT_THRESHOLD;
}
