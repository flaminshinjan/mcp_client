import OpenAI from "openai";
import { Config } from "../types/index.js";
import { logger } from "../utils/logger.js";

export class LLMService {
  private client: OpenAI;
  private model: string;

  constructor(config: Config) {
    this.client = new OpenAI({ apiKey: config.openai.apiKey });
    this.model = process.env.LLM_MODEL || "gpt-4o-mini";
  }

  /**
   * Generate a response using LLM
   */
  async generateResponse(query: string, context: string | string[]): Promise<string> {
    try {
      logger.info("Generating response with LLM");
      
      // Handle both string and array context
      let contextText = "";
      if (typeof context === "string") {
        contextText = context;
      } else if (Array.isArray(context) && context.length > 0) {
        contextText = `\n\nContext from knowledge base:\n${context.map((c, i) => `${i + 1}. ${c}`).join("\n\n")}`;
      }

      const prompt = `You are a helpful assistant that answers questions based on the provided context from a knowledge base and web search.

${contextText}

Question: ${query}

Provide a clear, concise answer based on the context. If the context doesn't contain enough information, say so.`;

      const response = await this.client.chat.completions.create({
        model: this.model,
        messages: [
          {
            role: "system",
            content: "You are a helpful assistant that answers questions based on provided context from knowledge base and web search results.",
          },
          {
            role: "user",
            content: prompt,
          },
        ],
        temperature: 0.7,
      });

      const answer = response.choices[0]?.message?.content || "I couldn't generate a response.";
      logger.info("Successfully generated LLM response");
      return answer;
    } catch (error) {
      logger.error("Failed to generate LLM response", { error });
      throw new Error(`LLM generation failed: ${(error as Error).message}`);
    }
  }
}

