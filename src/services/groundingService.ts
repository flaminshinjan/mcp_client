import { Config } from "../types/index.js";
import { logger } from "../utils/logger.js";

export interface GroundingResult {
  query: string;
  results: Array<{
    title: string;
    snippet: string;
    url: string;
  }>;
}

export class GroundingService {
  private apiKey?: string;
  private enabled: boolean;

  constructor(config: Config["grounding"]) {
    this.enabled = config.enabled;
    this.apiKey = config.apiKey;
  }

  /**
   * Perform web search for grounding
   */
  async searchWeb(query: string): Promise<GroundingResult | null> {
    if (!this.enabled) {
      logger.debug("Grounding is disabled, skipping web search");
      return null;
    }

    try {
      logger.info(`Performing web search: ${query}`);
      
      // Using Serper API for web search
      const response = await fetch("https://google.serper.dev/search", {
        method: "POST",
        headers: {
          "X-API-KEY": this.apiKey || "",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ q: query }),
      });

      if (!response.ok) {
        throw new Error(`Web search failed: ${response.statusText}`);
      }

      const data = await response.json() as any;

      const results: GroundingResult = {
        query,
        results: (data.organic || []).slice(0, 5).map((item: any) => ({
          title: item.title,
          snippet: item.snippet,
          url: item.link,
        })),
      };

      logger.info(`Web search found ${results.results.length} results`);
      return results;
    } catch (error) {
      logger.error("Web search failed", { error });
      // Don't throw - grounding is optional
      return null;
    }
  }

  /**
   * Determine if grounding is needed for a query
   */
  shouldGround(_query: string, contextResults: number): boolean {
    // Simple heuristic: if we have few context results, we might need grounding
    if (!this.enabled) {
      return false;
    }
    
    // Ground if we have less than 3 context results
    return contextResults < 3;
  }
}

