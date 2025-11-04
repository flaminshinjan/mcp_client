import { GroundingService } from "../services/groundingService.js";
import { logger } from "../utils/logger.js";

export interface WebSearchResult {
  query: string;
  results: Array<{
    title: string;
    snippet: string;
    url: string;
  }>;
  searchQuery?: string; // Alias for query to match ChatResponse type
}

export class WebSearchAgent {
  private groundingService: GroundingService;

  constructor(groundingService: GroundingService) {
    this.groundingService = groundingService;
  }

  /**
   * Perform web search to get additional context
   */
  async search(query: string): Promise<WebSearchResult | null> {
    logger.info(`WebSearchAgent: Searching web for "${query}"`);
    
    try {
      const result = await this.groundingService.searchWeb(query);
      if (result) {
        logger.info(`WebSearchAgent: Found ${result.results.length} web results`);
      }
      return result;
    } catch (error) {
      logger.error("WebSearchAgent: Web search failed", { error });
      return null;
    }
  }

  /**
   * Determine if web search should be performed
   */
  shouldSearch(query: string, hasKnowledgeBaseResults: boolean): boolean {
    // Enhanced logic: always perform web search if grounding is enabled
    if (!this.groundingService) {
      logger.debug("WebSearchAgent: No grounding service available");
      return false;
    }

    // Check for specific keywords that might benefit from web search
    const webSearchKeywords = [
      'web search', 'websearch', 'search web', 'do a web', 'google',
      'recent', 'latest', 'news', 'trends', 'current', 'today', 'now', 
      'industry', 'market', 'compare', 'vs', 'versus', 'competitor',
      'company information', 'about', 'history', 'background',
      'past working', 'experience', 'career', 'linkedin', 'more info'
    ];

    const queryLower = query.toLowerCase();
    const hasKeywords = webSearchKeywords.some(keyword => queryLower.includes(keyword));

    // Search if no KB results OR has keywords requesting web search
    // This ensures we always search when KB data is insufficient
    const shouldSearch = !hasKnowledgeBaseResults || hasKeywords;
    logger.info(`WebSearchAgent: shouldSearch(${query})=${shouldSearch}, keywords=${hasKeywords}, hasKB=${hasKnowledgeBaseResults}`);
    
    return shouldSearch;
  }
}

