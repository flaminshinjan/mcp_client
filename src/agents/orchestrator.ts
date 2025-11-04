import { AgentState, AgentContext, ChatResponse } from "../types/index.js";
import { logger } from "../utils/logger.js";
import { SearchAgent } from "./searchAgent.js";
import { WebSearchAgent } from "./webSearchAgent.js";
import { ResponseAgent } from "./responseAgent.js";

export class AgentOrchestrator {
  private context: AgentContext;
  private searchAgent: SearchAgent;
  private webSearchAgent: WebSearchAgent;
  private responseAgent: ResponseAgent;

  constructor(context: AgentContext, llmService: any) {
    this.context = context;
    
    // Initialize specialized agents
    this.searchAgent = new SearchAgent(context.vectorDb, context.embeddingClient);
    this.webSearchAgent = new WebSearchAgent(context.groundingClient);
    this.responseAgent = new ResponseAgent(llmService);
  }

  /**
   * Process a query through the agent pipeline
   */
  async processQuery(query: string): Promise<ChatResponse> {
    logger.info(`Processing query: ${query}`);

    const state: AgentState = {
      query,
      context: [],
      needsGrounding: false,
      response: "",
    };

    try {
      // Step 1: Search knowledge base using SearchAgent
      state.context = await this.searchAgent.search(query);

      // Step 2: Check if KB results actually answer the question
      // If KB has results but they might not answer the question, check with LLM
      let needsWebSearch = false;
      
      if (state.context.length === 0) {
        // No KB results - definitely need web search
        needsWebSearch = true;
      } else {
        // Check if query is asking for information likely not in CSV
        // (e.g., CEO, executive info, current news, company details not in records)
        needsWebSearch = await this.checkIfWebSearchNeeded(query, state.context);
      }

      // Also check explicit web search keywords
      if (!needsWebSearch) {
        needsWebSearch = this.webSearchAgent.shouldSearch(query, state.context.length > 0);
      }

      // Step 3: Perform web search if needed
      const webResults = needsWebSearch
        ? await this.webSearchAgent.search(query)
        : null;

      // Step 4: Generate response using ResponseAgent with both KB and web context
      state.response = await this.responseAgent.generateResponse(
        query,
        state.context,
        webResults
      );

      return {
        message: state.response,
        sources: state.context,
        grounding: webResults ? { 
          searchQuery: webResults.query, 
          results: webResults.results 
        } : undefined,
      };
    } catch (error) {
      logger.error("Failed to process query", { error });
      throw error;
    }
  }

  /**
   * Check if web search is needed based on query and KB results
   */
  private async checkIfWebSearchNeeded(query: string, kbResults: any[]): Promise<boolean> {
    const queryLower = query.toLowerCase();
    
    // Keywords that indicate queries about information likely not in CSV
    const webSearchIndicators = [
      'ceo', 'chief executive', 'president', 'founder', 'executive',
      'who is', 'who are', 'what is the', 'what are the',
      'current', 'recent', 'latest', 'now', 'today',
      'headquarters', 'founded', 'history', 'background',
      'stock price', 'market cap', 'revenue', 'earnings'
    ];

    // Check if query contains web search indicators
    const hasIndicator = webSearchIndicators.some(indicator => 
      queryLower.includes(indicator)
    );

    if (hasIndicator) {
      logger.info(`Query contains web search indicator, triggering web search`);
      return true;
    }

    // Check if KB results actually contain answer by looking at content
    // If KB results don't mention key terms from query, might need web search
    const queryWords = queryLower.split(/\s+/).filter(word => word.length > 3);
    const kbContent = kbResults.map(r => r.content.toLowerCase()).join(' ');
    
    // If query asks about something specific but KB content doesn't mention it
    // (e.g., asking about CEO but KB only has employees)
    const keyTermsMatch = queryWords.some(term => kbContent.includes(term));
    
    if (!keyTermsMatch && queryWords.length > 0) {
      logger.info(`KB results don't contain key terms from query, triggering web search`);
      return true;
    }

    return false;
  }

  /**
   * Ingest CSV data into the knowledge base
   */
  async ingestCSV(csvRecords: Array<{ id?: string; content: string; metadata?: Record<string, unknown> }>): Promise<void> {
    logger.info(`Ingesting ${csvRecords.length} CSV records`);

    try {
      // Generate embeddings for all records
      const texts = csvRecords.map((record) => record.content);
      const embeddings = await this.context.embeddingClient.generateEmbeddings(texts);

      // Upsert to PostgreSQL
      await this.context.vectorDb.upsertEmbeddings(embeddings, csvRecords);

      logger.info("Successfully ingested all CSV records");
    } catch (error) {
      logger.error("Failed to ingest CSV records", { error });
      throw error;
    }
  }
}

