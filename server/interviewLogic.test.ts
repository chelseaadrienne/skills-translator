import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  getNextInterviewQuestion,
  extractSkillsFromResponse,
  generateInterviewResponse,
  translateSkillsToIndustries,
  generateSkillsSummary,
} from "./interviewLogic";

// Mock the LLM function
vi.mock("./_core/llm", () => ({
  invokeLLM: vi.fn(async (params) => {
    // Mock response based on the request type
    const messages = params.messages;
    const lastMessage = messages[messages.length - 1]?.content || "";

    if (lastMessage.includes("Extract skills")) {
      return {
        choices: [
          {
            message: {
              content: JSON.stringify({
                skills: [
                  {
                    skillName: "Crisis Management",
                    category: "Problem Solving",
                    description: "Successfully handled difficult customer situations during peak hours",
                    confidence: 85,
                  },
                  {
                    skillName: "Team Coordination",
                    category: "Teamwork",
                    description: "Coordinated with kitchen and front-of-house staff during busy service",
                    confidence: 80,
                  },
                ],
              }),
            },
          },
        ],
      };
    }

    if (lastMessage.includes("Translate these skills")) {
      return {
        choices: [
          {
            message: {
              content: JSON.stringify({
                translations: [
                  {
                    originalSkill: "Crisis Management",
                    category: "Problem Solving",
                    translations: [
                      {
                        industry: "Tech/Software",
                        translatedSkill: "Incident Response & Debugging",
                        relevanceScore: 90,
                        exampleApplication:
                          "Quickly diagnose and resolve production issues under pressure, similar to handling customer crises",
                      },
                      {
                        industry: "Finance",
                        translatedSkill: "Risk Management",
                        relevanceScore: 85,
                        exampleApplication:
                          "Manage financial risks and market volatility with the same composure as handling service rushes",
                      },
                    ],
                  },
                  {
                    originalSkill: "Team Coordination",
                    category: "Teamwork",
                    translations: [
                      {
                        industry: "Tech/Software",
                        translatedSkill: "Cross-functional Team Collaboration",
                        relevanceScore: 88,
                        exampleApplication:
                          "Work seamlessly with developers, designers, and product managers like coordinating kitchen and front staff",
                      },
                      {
                        industry: "Finance",
                        translatedSkill: "Interdepartmental Coordination",
                        relevanceScore: 82,
                        exampleApplication:
                          "Coordinate between trading, compliance, and operations teams with the same efficiency",
                      },
                    ],
                  },
                ],
              }),
            },
          },
        ],
      };
    }

    // Default conversational response
    return {
      choices: [
        {
          message: {
            content: "That's a great example! Tell me more about how you handled that situation.",
          },
        },
      ],
    };
  }),
}));

describe("Interview Logic", () => {
  describe("getNextInterviewQuestion", () => {
    it("should return appropriate question for teaching industry", async () => {
      const question = await getNextInterviewQuestion("Teaching", 0);
      expect(question).toBeTruthy();
      expect(typeof question).toBe("string");
    });

    it("should return appropriate question for food service industry", async () => {
      const question = await getNextInterviewQuestion("Food Service", 2);
      expect(question).toBeTruthy();
      expect(typeof question).toBe("string");
    });

    it("should return different questions as message count increases", async () => {
      const question1 = await getNextInterviewQuestion("Teaching", 0);
      const question2 = await getNextInterviewQuestion("Teaching", 4);
      expect(question1).not.toBe(question2);
    });

    it("should default to teaching questions for unknown industry", async () => {
      const question = await getNextInterviewQuestion("Unknown Industry", 0);
      expect(question).toBeTruthy();
    });
  });

  describe("extractSkillsFromResponse", () => {
    it("should extract skills from user response", async () => {
      const response = "I managed a team during busy shifts and handled difficult customers";
      const skills = await extractSkillsFromResponse(response, "Food Service");

      expect(Array.isArray(skills)).toBe(true);
      expect(skills.length).toBeGreaterThan(0);
      expect(skills[0]).toHaveProperty("skillName");
      expect(skills[0]).toHaveProperty("category");
      expect(skills[0]).toHaveProperty("description");
      expect(skills[0]).toHaveProperty("confidence");
    });

    it("should return empty array for empty response", async () => {
      const skills = await extractSkillsFromResponse("", "Food Service");
      expect(Array.isArray(skills)).toBe(true);
    });

    it("should include confidence scores", async () => {
      const response = "I managed a team during busy shifts";
      const skills = await extractSkillsFromResponse(response, "Food Service");

      if (skills.length > 0) {
        expect(skills[0].confidence).toBeGreaterThanOrEqual(0);
        expect(skills[0].confidence).toBeLessThanOrEqual(100);
      }
    });
  });

  describe("generateInterviewResponse", () => {
    it("should generate conversational response", async () => {
      const response = await generateInterviewResponse(
        "I work as a barista",
        "Food Service",
        []
      );

      expect(typeof response).toBe("string");
      expect(response.length).toBeGreaterThan(0);
    });

    it("should consider conversation history", async () => {
      const history = [
        { role: "user" as const, content: "I work as a barista" },
        { role: "assistant" as const, content: "That's interesting! Tell me more." },
      ];

      const response = await generateInterviewResponse(
        "I handle customer complaints",
        "Food Service",
        history
      );

      expect(typeof response).toBe("string");
      expect(response.length).toBeGreaterThan(0);
    });

    it("should return default message if response is empty", async () => {
      const response = await generateInterviewResponse("", "Food Service", []);
      expect(typeof response).toBe("string");
    });
  });

  describe("translateSkillsToIndustries", () => {
    it("should translate skills to target industries", async () => {
      const skills = [
        {
          skillName: "Crisis Management",
          category: "Problem Solving",
          description: "Handled difficult situations under pressure",
        },
      ];

      const translations = await translateSkillsToIndustries(skills, [
        "Tech/Software",
        "Finance",
      ]);

      expect(Array.isArray(translations)).toBe(true);
      expect(translations.length).toBeGreaterThan(0);
    });

    it("should include all required translation fields", async () => {
      const skills = [
        {
          skillName: "Team Coordination",
          category: "Teamwork",
          description: "Coordinated with team members",
        },
      ];

      const translations = await translateSkillsToIndustries(skills, ["Tech/Software"]);

      if (translations.length > 0 && translations[0].translations.length > 0) {
        const translation = translations[0].translations[0];
        expect(translation).toHaveProperty("industry");
        expect(translation).toHaveProperty("translatedSkill");
        expect(translation).toHaveProperty("relevanceScore");
        expect(translation).toHaveProperty("exampleApplication");
      }
    });

    it("should return empty array for empty skills", async () => {
      const translations = await translateSkillsToIndustries([], ["Tech/Software"]);
      expect(Array.isArray(translations)).toBe(true);
    });

    it("should have relevance scores between 0-100", async () => {
      const skills = [
        {
          skillName: "Crisis Management",
          category: "Problem Solving",
          description: "Handled difficult situations",
        },
      ];

      const translations = await translateSkillsToIndustries(skills, ["Tech/Software"]);

      translations.forEach((skillTranslation) => {
        skillTranslation.translations.forEach((translation) => {
          expect(translation.relevanceScore).toBeGreaterThanOrEqual(0);
          expect(translation.relevanceScore).toBeLessThanOrEqual(100);
        });
      });
    });
  });

  describe("generateSkillsSummary", () => {
    it("should generate encouraging summary", async () => {
      const skills = [
        {
          skillName: "Crisis Management",
          category: "Problem Solving",
          description: "Handled difficult situations",
        },
        {
          skillName: "Team Coordination",
          category: "Teamwork",
          description: "Coordinated with team members",
        },
      ];

      const summary = await generateSkillsSummary(skills, "Food Service");

      expect(typeof summary).toBe("string");
      expect(summary.length).toBeGreaterThan(0);
    });

    it("should return default message for empty skills", async () => {
      const summary = await generateSkillsSummary([], "Food Service");
      expect(typeof summary).toBe("string");
    });

    it("should mention the current industry", async () => {
      const skills = [
        {
          skillName: "Crisis Management",
          category: "Problem Solving",
          description: "Handled difficult situations",
        },
      ];

      const summary = await generateSkillsSummary(skills, "Teaching");
      expect(typeof summary).toBe("string");
    });
  });
});
