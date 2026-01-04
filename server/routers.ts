import { z } from "zod";
import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router, protectedProcedure } from "./_core/trpc";
import {
  createInterview,
  getInterviewById,
  getInterviewMessages,
  addMessage,
  getInterviewSkills,
  addSkill,
  getUserInterviews,
  updateInterviewStatus,
  addSkillTranslation,
} from "./db";
import {
  generateInterviewResponse,
  extractSkillsFromResponse,
  translateSkillsToIndustries,
} from "./interviewLogic";

export const appRouter = router({
  // if you need to use socket.io, read and register route in server/_core/index.ts, all api should start with '/api/' so that the gateway can route correctly
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  interview: router({
    start: protectedProcedure
      .input(
        z.object({
          currentIndustry: z.string(),
          targetIndustries: z.array(z.string()),
        })
      )
      .mutation(async ({ ctx, input }) => {
        const interviewId = await createInterview(
          ctx.user.id,
          input.currentIndustry,
          input.targetIndustries
        );
        return { interviewId };
      }),

    getMessages: protectedProcedure
      .input(z.object({ interviewId: z.number() }))
      .query(async ({ input }) => {
        return getInterviewMessages(input.interviewId);
      }),

    sendMessage: protectedProcedure
      .input(
        z.object({
          interviewId: z.number(),
          userMessage: z.string(),
        })
      )
      .mutation(async ({ input }) => {
        // Add user message
        await addMessage(input.interviewId, "user", input.userMessage);

        // Get conversation history
        const messages = await getInterviewMessages(input.interviewId);
        const interview = await getInterviewById(input.interviewId);

        if (!interview) throw new Error("Interview not found");

        // Generate AI response
        const conversationHistory = messages.map((m) => ({
          role: m.role as "user" | "assistant",
          content: m.content,
        }));

        const aiResponse = await generateInterviewResponse(
          input.userMessage,
          interview.currentIndustry,
          conversationHistory
        );

        // Add AI response
        await addMessage(input.interviewId, "assistant", aiResponse);

        // Extract skills from user message periodically
        if (messages.length % 4 === 0) {
          const skills = await extractSkillsFromResponse(
            input.userMessage,
            interview.currentIndustry
          );

          for (const skill of skills) {
            await addSkill(
              input.interviewId,
              skill.skillName,
              skill.category,
              skill.description,
              skill.confidence,
              input.userMessage
            );
          }
        }

        return { aiResponse };
      }),

    complete: protectedProcedure
      .input(z.object({ interviewId: z.number() }))
      .mutation(async ({ input }) => {
        const interview = await getInterviewById(input.interviewId);
        if (!interview) throw new Error("Interview not found");

        // Get all skills from this interview
        const skills = await getInterviewSkills(input.interviewId);

        // Translate skills to target industries
        const targetIndustries = JSON.parse(interview.targetIndustries);
        const translations = await translateSkillsToIndustries(
          skills.map((s) => ({
            skillName: s.skillName,
            category: s.category,
            description: s.description || "",
          })),
          targetIndustries
        );

        // Save translations to database
        for (const skillTranslation of translations) {
          const skill = skills.find((s) => s.skillName === skillTranslation.originalSkill);
          if (skill) {
            for (const trans of skillTranslation.translations) {
              await addSkillTranslation(
                skill.id,
                trans.industry,
                trans.translatedSkill,
                trans.exampleApplication,
                trans.relevanceScore
              );
            }
          }
        }

        // Update interview status
        await updateInterviewStatus(input.interviewId, "completed");

        return { success: true, translations };
      }),

    getInterviewData: protectedProcedure
      .input(z.object({ interviewId: z.number() }))
      .query(async ({ input }) => {
        const interview = await getInterviewById(input.interviewId);
        const skills = await getInterviewSkills(input.interviewId);
        const messages = await getInterviewMessages(input.interviewId);

        return {
          interview,
          skills,
          messages,
        };
      }),

    getUserInterviews: protectedProcedure.query(async ({ ctx }) => {
      return getUserInterviews(ctx.user.id);
    }),
  }),
});

export type AppRouter = typeof appRouter;
