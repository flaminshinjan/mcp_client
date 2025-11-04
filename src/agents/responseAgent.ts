import { SearchResult } from "../types/index.js";
import { logger } from "../utils/logger.js";

export interface WebContext {
  query: string;
  results: Array<{
    title: string;
    snippet: string;
    url: string;
  }>;
}

export class ResponseAgent {
  private llmService: any;

  constructor(llmService: any) {
    this.llmService = llmService;
  }

  /**
   * Generate a response based on knowledge base context and web search
   */
  async generateResponse(
    query: string,
    kbContext: SearchResult[],
    webContext?: WebContext | null
  ): Promise<string> {
    logger.info("ResponseAgent: Generating response");

    // If no context at all
    if (kbContext.length === 0 && !webContext) {
      return "I couldn't find relevant information in the knowledge base or on the web.";
    }

    // Build context from knowledge base
    let contextText = "";
    if (kbContext.length > 0) {
      contextText = "=== Knowledge Base Results ===\n";
      contextText += kbContext.map((result, idx) => 
        `[${idx + 1}] ${result.content}`
      ).join("\n\n");
    }

    // Add web search context if available
    if (webContext && webContext.results.length > 0) {
      contextText += "\n\n=== Web Search Results ===\n";
      contextText += webContext.results.map((result, idx) => 
        `[Web ${idx + 1}] ${result.title}\n${result.snippet}\nSource: ${result.url}`
      ).join("\n\n");
    }

    // Generate response using LLM with enhanced context
    const response = await this.llmService.generateResponse(query, contextText);

    return response;
  }

  /**
   * Generate a response with structured information extraction
   */
  async generateStructuredResponse(
    query: string,
    kbContext: SearchResult[],
    webContext?: WebContext | null
  ): Promise<{
    answer: string;
    confidence: 'high' | 'medium' | 'low';
    sources: string[];
  }> {
    logger.info("ResponseAgent: Generating structured response");

    const answer = await this.generateResponse(query, kbContext, webContext);

    // Determine confidence based on available context
    let confidence: 'high' | 'medium' | 'low' = 'low';
    if (kbContext.length >= 3) {
      confidence = 'high';
    } else if (kbContext.length >= 1 || webContext) {
      confidence = 'medium';
    }

    // Extract sources
    const sources: string[] = [];
    kbContext.forEach(result => {
      if (result.metadata?.id) {
        sources.push(`KB: ${result.metadata.id as string}`);
      }
    });
    if (webContext) {
      webContext.results.forEach(result => {
        sources.push(`Web: ${result.url}`);
      });
    }

    return {
      answer,
      confidence,
      sources,
    };
  }
}

