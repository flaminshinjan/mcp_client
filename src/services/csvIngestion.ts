import { parse } from "csv-parse/sync";
import fs from "fs/promises";
import path from "path";
import { CSVRecord } from "../types/index.js";
import { logger } from "../utils/logger.js";

export class CSVIngestionService {
  /**
   * Parse a CSV file and return structured records
   */
  async parseCSV(filePath: string): Promise<CSVRecord[]> {
    try {
      logger.info(`Parsing CSV file: ${filePath}`);
      
      const fileContent = await fs.readFile(filePath, "utf-8");
      const records = parse(fileContent, {
        columns: true,
        skip_empty_lines: true,
        trim: true,
      });

      // Transform records into our format
      const csvRecords: CSVRecord[] = records.map((record: any, index: number) => {
        // Combine all columns into content string
        const content = Object.entries(record)
          .map(([key, value]) => `${key}: ${value}`)
          .join("\n");

        // Store column values as metadata
        const metadata = { ...record, rowIndex: index };

        return {
          id: `${path.basename(filePath)}-${index}`,
          content,
          metadata,
        };
      });

      logger.info(`Successfully parsed ${csvRecords.length} records from CSV`);
      return csvRecords;
    } catch (error) {
      logger.error(`Failed to parse CSV file: ${filePath}`, { error });
      throw new Error(`Failed to parse CSV: ${(error as Error).message}`);
    }
  }

  /**
   * Parse CSV and return raw records for table insertion
   */
  async parseCSVRaw(filePath: string): Promise<{ headers: string[], records: any[] }> {
    try {
      logger.info(`Parsing CSV file (raw): ${filePath}`);
      
      const fileContent = await fs.readFile(filePath, "utf-8");
      const records = parse(fileContent, {
        columns: true,
        skip_empty_lines: true,
        trim: true,
      });

      if (records.length === 0) {
        return { headers: [], records: [] };
      }

      const headers = Object.keys(records[0]);

      logger.info(`Successfully parsed ${records.length} raw records from CSV`);
      return { headers, records };
    } catch (error) {
      logger.error(`Failed to parse CSV file: ${filePath}`, { error });
      throw new Error(`Failed to parse CSV: ${(error as Error).message}`);
    }
  }

  /**
   * Validate CSV file exists and is readable
   */
  async validateCSV(filePath: string): Promise<boolean> {
    try {
      await fs.access(filePath);
      const stats = await fs.stat(filePath);
      return stats.isFile();
    } catch (error) {
      logger.error(`CSV file validation failed: ${filePath}`, { error });
      return false;
    }
  }

  /**
   * Get file metadata
   */
  async getFileMetadata(filePath: string): Promise<{ size: number; modified: Date }> {
    try {
      const stats = await fs.stat(filePath);
      return {
        size: stats.size,
        modified: stats.mtime,
      };
    } catch (error) {
      logger.error(`Failed to get file metadata: ${filePath}`, { error });
      throw new Error(`Failed to get file metadata: ${(error as Error).message}`);
    }
  }
}

