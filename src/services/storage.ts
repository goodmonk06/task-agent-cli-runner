import Database from 'better-sqlite3';
import * as path from 'path';
import * as fs from 'fs';
import { TaskRun } from '../types';

export class TaskRunStorage {
  private db: Database.Database;

  constructor(dbPath?: string) {
    const defaultPath = path.join(process.cwd(), 'task-runs.db');
    const dbFile = dbPath || defaultPath;

    // Ensure the directory exists
    const dir = path.dirname(dbFile);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    this.db = new Database(dbFile);
    this.initDatabase();
  }

  private initDatabase(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS task_runs (
        id TEXT PRIMARY KEY,
        task_id TEXT NOT NULL,
        started_at TEXT NOT NULL,
        finished_at TEXT,
        status TEXT NOT NULL,
        input_json TEXT NOT NULL,
        output_text TEXT,
        log_json TEXT
      )
    `);
  }

  /**
   * Create a new task run
   */
  create(taskRun: TaskRun): void {
    const stmt = this.db.prepare(`
      INSERT INTO task_runs (id, task_id, started_at, finished_at, status, input_json, output_text, log_json)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    stmt.run(
      taskRun.id,
      taskRun.taskId,
      taskRun.startedAt,
      taskRun.finishedAt || null,
      taskRun.status,
      JSON.stringify(taskRun.inputJson),
      taskRun.outputText || null,
      taskRun.logJson ? JSON.stringify(taskRun.logJson) : null
    );
  }

  /**
   * Update an existing task run
   */
  update(taskRun: TaskRun): void {
    const stmt = this.db.prepare(`
      UPDATE task_runs
      SET finished_at = ?, status = ?, output_text = ?, log_json = ?
      WHERE id = ?
    `);

    stmt.run(
      taskRun.finishedAt || null,
      taskRun.status,
      taskRun.outputText || null,
      taskRun.logJson ? JSON.stringify(taskRun.logJson) : null,
      taskRun.id
    );
  }

  /**
   * Get a task run by ID
   */
  getById(id: string): TaskRun | null {
    const stmt = this.db.prepare('SELECT * FROM task_runs WHERE id = ?');
    const row = stmt.get(id) as any;

    if (!row) {
      return null;
    }

    return this.rowToTaskRun(row);
  }

  /**
   * Get all task runs for a specific task
   */
  getByTaskId(taskId: string, limit: number = 10): TaskRun[] {
    const stmt = this.db.prepare(`
      SELECT * FROM task_runs
      WHERE task_id = ?
      ORDER BY started_at DESC
      LIMIT ?
    `);

    const rows = stmt.all(taskId, limit) as any[];
    return rows.map(row => this.rowToTaskRun(row));
  }

  /**
   * Get all task runs
   */
  getAll(limit: number = 50): TaskRun[] {
    const stmt = this.db.prepare(`
      SELECT * FROM task_runs
      ORDER BY started_at DESC
      LIMIT ?
    `);

    const rows = stmt.all(limit) as any[];
    return rows.map(row => this.rowToTaskRun(row));
  }

  private rowToTaskRun(row: any): TaskRun {
    return {
      id: row.id,
      taskId: row.task_id,
      startedAt: row.started_at,
      finishedAt: row.finished_at,
      status: row.status,
      inputJson: JSON.parse(row.input_json),
      outputText: row.output_text,
      logJson: row.log_json ? JSON.parse(row.log_json) : undefined
    };
  }

  close(): void {
    this.db.close();
  }
}
