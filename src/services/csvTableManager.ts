import { Pool } from "pg";
import { logger } from "../utils/logger.js";

export class CSVTableManager {
  private pool: Pool;
  private tableName: string;

  constructor(config: {
    host: string;
    port: number;
    database: string;
    user: string;
    password: string;
  }, tableName: string) {
    this.pool = new Pool({
      host: config.host,
      port: config.port,
      database: config.database,
      user: config.user,
      password: config.password,
      max: 20,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 2000,
    });

    this.tableName = tableName;

    this.pool.on('error', (err) => {
      logger.error('Unexpected error on idle client', { error: err });
    });
  }

  /**
   * Initialize the raw CSV data table
   */
  async initialize(columns: string[]): Promise<void> {
    try {
      logger.info(`Initializing CSV data table: ${this.tableName}`);
      
      const client = await this.pool.connect();
      
      try {
        // Check if table exists
        const tableCheck = await client.query(
          `SELECT EXISTS (
            SELECT FROM information_schema.tables 
            WHERE table_schema = 'public' 
            AND table_name = $1
          )`,
          [this.tableName]
        );

        if (!tableCheck.rows[0].exists) {
          logger.info(`Creating raw data table: ${this.tableName}`);
          
          // Create table with dynamic columns based on CSV headers
          const columnDefs = columns.map(col => {
            const safeCol = `"${col.replace(/"/g, '""')}"`;
            return `${safeCol} TEXT`;
          });

          await client.query(`
            CREATE TABLE ${this.tableName} (
              ${columnDefs.join(',\n              ')},
              created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
          `);

          logger.info("Raw data table created successfully");
        } else {
          logger.info("Raw data table already exists");
        }
      } finally {
        client.release();
      }

      logger.info(`CSV data table ready: ${this.tableName}`);
    } catch (error) {
      logger.error("Failed to initialize CSV data table", { error });
      throw new Error(`CSV table initialization failed: ${(error as Error).message}`);
    }
  }

  /**
   * Insert CSV records into the table
   */
  async insertRecords(records: any[]): Promise<void> {
    try {
      logger.info(`Inserting ${records.length} records into ${this.tableName}`);
      
      const client = await this.pool.connect();

      try {
        if (records.length === 0) return;

        // Get columns from first record
        const columns = Object.keys(records[0]);
        const safeColumns = columns.map(col => `"${col.replace(/"/g, '""')}"`);

        await client.query('BEGIN');

        for (const record of records) {
          const values = columns.map(col => record[col] || '');
          const placeholders = values.map((_, i) => `$${i + 1}`).join(', ');

          await client.query(
            `INSERT INTO ${this.tableName} (${safeColumns.join(', ')})
             VALUES (${placeholders})`,
            values
          );
        }

        await client.query('COMMIT');
        logger.info(`Successfully inserted ${records.length} records`);
      } catch (error) {
        await client.query('ROLLBACK');
        throw error;
      } finally {
        client.release();
      }
    } catch (error) {
      logger.error("Failed to insert records", { error });
      throw new Error(`Insert failed: ${(error as Error).message}`);
    }
  }

  /**
   * Get all records from table
   */
  async getAllRecords(): Promise<any[]> {
    try {
      const client = await this.pool.connect();

      try {
        const result = await client.query(`SELECT * FROM ${this.tableName} ORDER BY created_at DESC`);
        return result.rows;
      } finally {
        client.release();
      }
    } catch (error) {
      logger.error("Failed to get records", { error });
      throw new Error(`Get records failed: ${(error as Error).message}`);
    }
  }

  async close(): Promise<void> {
    await this.pool.end();
  }
}

