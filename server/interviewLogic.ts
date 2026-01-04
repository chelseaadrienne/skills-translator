import { invokeLLM } from "./_core/llm";
import { addSkill, addSkillTranslation, getInterviewMessages } from "./db";

/**
 * Industry-specific interview questions to guide users through their work experience
 */
const INTERVIEW_QUESTIONS: Record<string, string[]> = {
  teaching: [
    "What subjects or grade levels do you typically teach?",
    "Describe a time when you had to manage a difficult classroom situation. How did you handle it?",
    "Tell me about a project or lesson you designed from scratch. What was your approach?",
    "How do you track student progress and adapt your teaching methods?",
    "Describe your experience collaborating with other teachers or staff members.",
  ],
  "food service": [
    "What's your typical shift like? Walk me through a busy service.",
    "Tell me about a time you had to handle a difficult customer. How did you resolve it?",
    "Describe your experience working under pressure during peak hours.",
    "Have you trained new staff members? What was that experience like?",
    "Tell me about a time you identified an inefficiency and suggested an improvement.",
  ],
  healthcare: [
    "What's your role and what does a typical day look like?",
    "Describe a time you had to make a quick decision with limited information.",
    "Tell me about your experience working in a team environment.",
    "How do you handle stressful or emotional situations?",
    "Describe your experience with documentation and attention to detail.",
  ],
  retail: [
    "What's your experience with customer service?",
    "Tell me about a time you exceeded a customer's expectations.",
    "Describe your experience with inventory management or stock control.",
    "Have you worked toward sales targets? How did you approach this?",
    "Tell me about a time you had to work as part of a team to solve a problem.",
  ],
  construction: [
    "What types of projects have you worked on?",
    "Describe your experience with safety protocols and compliance.",
    "Tell me about a time you had to troubleshoot a problem on site.",
    "How do you manage your time and prioritize tasks on a project?",
    "Describe your experience working with tools and equipment.",
  ],
};

/**
 * Skill categories and their definitions for extraction
 */
const SKILL_CATEGORIES = [
  "Project Management",
  "Communication",
  "Leadership",
  "Problem Solving",
  "Time Management",
  "Teamwork",
  "Customer Service",
  "Technical Skills",
  "Adaptability",
  "Attention to Detail",
  "Crisis Management",
  "Training & Development",
  "Decision Making",
  "Conflict Resolution",
  "Organization",
];

/**
 * Get the next interview question based on conversation progress
 */
export async function getNextInterviewQuestion(
  currentIndustry: string,
  messageCount: number
): Promise<string> {
  const industryLower = currentIndustry.toLowerCase();
  const questions = INTERVIEW_QUESTIONS[industryLower] || INTERVIEW_QUESTIONS.teaching;
  const questionIndex = Math.min(messageCount / 2, questions.length - 1);
  return questions[Math.floor(questionIndex)];
}

/**
 * Extract skills from user response using AI
 */
export async function extractSkillsFromResponse(
  userResponse: string,
  currentIndustry: string
): Promise<Array<{ skillName: string; category: string; description: string; confidence: number }>> {
  const systemPrompt = `You are an expert career coach specializing in identifying transferable skills. 
Analyze the user's response about their work experience and extract professional skills they've demonstrated.
Focus on identifying skills that are transferable across industries.

Skill categories to consider: ${SKILL_CATEGORIES.join(", ")}

Respond with a JSON array of skills found. Each skill should have:
- skillName: The specific skill demonstrated
- category: One of the categories above
- description: How the user demonstrated this skill (2-3 sentences)
- confidence: 0-100 confidence score that this skill was demonstrated

Only include skills that are clearly demonstrated in the response. Be selective and accurate.`;

  const response = await invokeLLM({
    messages: [
      {
        role: "system",
        content: systemPrompt,
      },
      {
        role: "user",
        content: `Extract skills from this work experience: "${userResponse}"`,
      },
    ],
    response_format: {
      type: "json_schema",
      json_schema: {
        name: "skills_extraction",
        strict: true,
        schema: {
          type: "object",
          properties: {
            skills: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  skillName: { type: "string" },
                  category: { type: "string" },
                  description: { type: "string" },
                  confidence: { type: "number", minimum: 0, maximum: 100 },
                },
                required: ["skillName", "category", "description", "confidence"],
                additionalProperties: false,
              },
            },
          },
          required: ["skills"],
          additionalProperties: false,
        },
      },
    },
  });

  try {
    const content = response.choices[0]?.message.content;
    if (!content || typeof content !== "string") return [];
    const parsed = JSON.parse(content);
    return parsed.skills || [];
  } catch (error) {
    console.error("Failed to parse skills extraction:", error);
    return [];
  }
}

/**
 * Generate conversational AI response to user input
 */
export async function generateInterviewResponse(
  userMessage: string,
  currentIndustry: string,
  conversationHistory: Array<{ role: "user" | "assistant"; content: string }>
): Promise<string> {
  const systemPrompt = `You are an empathetic and insightful career coach conducting an interview about someone's work experience in ${currentIndustry}.
Your goal is to understand their day-to-day responsibilities, challenges, and achievements to identify transferable skills.

Guidelines:
- Ask follow-up questions to understand their experience better
- Be conversational and encouraging
- Focus on specific examples and concrete situations
- Acknowledge their experiences and validate their skills
- Gradually explore different aspects of their work (daily tasks, challenges, achievements, teamwork, etc.)
- Keep responses concise (2-3 sentences)
- After gathering enough information (usually after 5-6 exchanges), offer to analyze their skills`;

  const response = await invokeLLM({
    messages: [
      {
        role: "system",
        content: systemPrompt,
      },
      ...conversationHistory,
      {
        role: "user",
        content: userMessage,
      },
    ],
  });

  const content = response.choices[0]?.message.content;
  if (typeof content === "string") {
    return content;
  }
  return "I appreciate you sharing that. Tell me more about your experience.";
}

/**
 * Translate skills to target industries
 */
export async function translateSkillsToIndustries(
  skills: Array<{ skillName: string; category: string; description: string }>,
  targetIndustries: string[]
): Promise<
  Array<{
    originalSkill: string;
    category: string;
    translations: Array<{
      industry: string;
      translatedSkill: string;
      relevanceScore: number;
      exampleApplication: string;
    }>;
  }>
> {
  const systemPrompt = `You are an expert in career transitions and industry-specific skill terminology.
Your task is to translate generic professional skills into industry-specific terminology and applications.

For each skill, provide translations for the target industries with:
- translatedSkill: The industry-specific term for this skill
- relevanceScore: 0-100 how relevant this skill is in that industry
- exampleApplication: A 1-2 sentence example of how this skill applies in that industry

Respond with a JSON array matching the input structure.`;

  const skillsDescription = skills
    .map((s) => `${s.skillName} (${s.category}): ${s.description}`)
    .join("\n");

  const response = await invokeLLM({
    messages: [
      {
        role: "system",
        content: systemPrompt,
      },
      {
        role: "user",
        content: `Translate these skills to ${targetIndustries.join(", ")} industries:\n\n${skillsDescription}`,
      },
    ],
    response_format: {
      type: "json_schema",
      json_schema: {
        name: "skill_translations",
        strict: true,
        schema: {
          type: "object",
          properties: {
            translations: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  originalSkill: { type: "string" },
                  category: { type: "string" },
                  translations: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        industry: { type: "string" },
                        translatedSkill: { type: "string" },
                        relevanceScore: { type: "number", minimum: 0, maximum: 100 },
                        exampleApplication: { type: "string" },
                      },
                      required: ["industry", "translatedSkill", "relevanceScore", "exampleApplication"],
                      additionalProperties: false,
                    },
                  },
                },
                required: ["originalSkill", "category", "translations"],
                additionalProperties: false,
              },
            },
          },
          required: ["translations"],
          additionalProperties: false,
        },
      },
    },
  });

  try {
    const content = response.choices[0]?.message.content;
    if (!content || typeof content !== "string") return [];
    const parsed = JSON.parse(content);
    return parsed.translations || [];
  } catch (error) {
    console.error("Failed to parse skill translations:", error);
    return [];
  }
}

/**
 * Generate a summary of extracted skills for the user
 */
export async function generateSkillsSummary(
  skills: Array<{ skillName: string; category: string; description: string }>,
  currentIndustry: string
): Promise<string> {
  const skillsList = skills.map((s) => `- ${s.skillName} (${s.category})`).join("\n");

  const response = await invokeLLM({
    messages: [
      {
        role: "system",
        content: `You are a career coach summarizing a person's identified skills. 
Create an encouraging and insightful summary that validates their experience and highlights the value of their skills.`,
      },
      {
        role: "user",
        content: `Summarize these skills identified from a ${currentIndustry} professional:\n\n${skillsList}\n\nCreate a 2-3 sentence summary that's encouraging and highlights how valuable these skills are.`,
      },
    ],
  });

  const content = response.choices[0]?.message.content;
  if (typeof content === "string") {
    return content;
  }
  return "You've demonstrated a strong set of transferable skills!";
}
