# Task Agent CLI Runner

A production-ready CLI-based AI task agent runner that enables you to define, execute, and track AI-powered tasks using YAML configurations. Built with TypeScript, it supports multiple LLM providers (OpenAI and Anthropic) and provides comprehensive task execution history.

## Overview

This CLI tool allows developers and teams to:
- Define reusable AI tasks using simple YAML files
- Execute tasks with type-safe inputs and comprehensive logging
- Track execution history with SQLite storage
- Use template-based prompts with variable substitution
- Monitor performance with built-in metrics
- Scale easily with Docker support

Perfect for automation workflows, content generation, code review, and any task that benefits from LLM-powered processing.

## Tech Stack

- **Runtime**: Node.js 20+ with TypeScript
- **CLI Framework**: Commander.js
- **LLM Providers**: OpenAI GPT-4 & Anthropic Claude
- **Storage**: SQLite (better-sqlite3)
- **Validation**: Zod
- **Testing**: Vitest
- **Logging**: Winston
- **Code Quality**: ESLint, Prettier

## Domain Model

### Core Entities

**TaskDefinition**
- `id`: Unique identifier
- `name`: Human-readable name
- `description`: What the task does
- `promptTemplate`: Template with {{variable}} placeholders
- `tools`: Array of tool names (interface for future extensions)
- `config`: LLM configuration (provider, model, temperature, etc.)

**TaskRun**
- `id`: UUID for the run
- `taskId`: Reference to TaskDefinition
- `startedAt`: ISO timestamp
- `finishedAt`: ISO timestamp (when complete)
- `status`: running | completed | failed
- `inputJson`: Input parameters provided
- `outputText`: LLM response
- `logJson`: Execution metadata (duration, tokens, errors, etc.)

### Relationships

```
TaskDefinition (1) ──< (N) TaskRun
```

Each TaskDefinition can have multiple TaskRuns, creating an audit trail of all executions.

## Getting Started

### Requirements

- Node.js 20 or higher
- npm or pnpm
- API key for OpenAI or Anthropic (or both)

### Setup Steps

1. **Clone and install dependencies**

```bash
git clone <repository-url>
cd task-agent-cli-runner
npm install
```

2. **Configure environment**

```bash
cp .env.example .env
# Edit .env and add your API keys:
# OPENAI_API_KEY=sk-...
# ANTHROPIC_API_KEY=sk-ant-...
```

3. **Build the project**

```bash
npm run build
```

4. **Seed demo data**

```bash
npm run db:seed
```

5. **Run demo**

```bash
npm run demo
```

### Development Mode

```bash
# Run in dev mode with hot reload
npm run dev -- list

# Run tests
npm test

# Run tests in watch mode
npm run test:watch

# Check types
npm run typecheck

# Lint code
npm run lint

# Format code
npm run format
```

### Docker Setup

1. **Using Docker Compose** (recommended)

```bash
# Copy environment file
cp .env.example .env
# Edit .env with your API keys

# Build and run
docker compose up

# Run commands
docker compose exec app node dist/cli.js list
```

2. **Using Docker directly**

```bash
# Build image
docker build -t task-agent-runner .

# Run container
docker run -it --rm \
  -v $(pwd)/tasks:/app/tasks \
  -v $(pwd)/logs:/app/logs \
  -e OPENAI_API_KEY=your-key \
  task-agent-runner node dist/cli.js list
```

## Example Flow: Email Reply Generation

This demonstrates the complete vertical slice from task definition to execution.

### 1. Task Definition (tasks/email-reply.yml)

```yaml
id: email-reply
name: Email Reply Generator
description: Generate professional email reply drafts
promptTemplate: |
  You are a professional email assistant. Generate a polite reply.

  Original Email:
  From: {{from}}
  Subject: {{subject}}

  {{body}}

  Context/Instructions: {{context}}

  Generate a professional reply with greeting and closing.
tools:
  - email_formatter
  - tone_analyzer
config:
  provider: anthropic
  model: claude-3-5-sonnet-20241022
  maxTokens: 1500
  temperature: 0.7
```

### 2. Execution

```bash
agent run email-reply --input '{
  "from": "client@company.com",
  "subject": "Project Update Request",
  "body": "Could you provide an update on the current status?",
  "context": "Provide a brief positive update, mention we are on track"
}'
```

### 3. Output

```
[OK] Task completed successfully!

Output:
Hi there,

Thanks for checking in! I'm pleased to report that the project is
progressing smoothly and we're on track to meet our milestones.

We've completed the initial phase and are now moving into implementation.
I'll send you a more detailed update by end of week with specifics on
what we've accomplished and what's coming next.

Please let me know if you have any specific questions or concerns.

Best regards

Run ID: 550e8400-e29b-41d4-a716-446655440000
```

### 4. View History

```bash
agent history email-reply

# Output shows:
# - All previous runs
# - Execution times
# - Status (completed/failed)
# - Input/output previews
```

## CLI Commands

### Core Commands

```bash
# List all available tasks
agent list

# Create a new task template
agent init-task my-task

# Run a task
agent run <task-name> --input '{"key": "value"}'

# View execution history
agent history <task-name> [--limit 20]

# Run demo (if API keys configured)
npm run demo

# Seed database with sample data
npm run db:seed
```

### Examples

```bash
# Summarize markdown content
agent run summarize-markdown --input '{
  "content": "# My Document\n\nThis is the content..."
}'

# Review code
agent run code-review --input '{
  "language": "typescript",
  "code": "function example() { return true; }"
}'

# Generate email reply
agent run email-reply --input '{
  "from": "user@example.com",
  "subject": "Question",
  "body": "Can you help?",
  "context": "Provide helpful response"
}'
```

## Project Structure

```
task-agent-cli-runner/
├── src/
│   ├── cli.ts                    # CLI entry point
│   ├── types/                    # TypeScript type definitions
│   │   └── index.ts
│   ├── schemas/                  # Zod validation schemas
│   │   └── index.ts
│   ├── lib/                      # Shared utilities
│   │   ├── logger.ts            # Winston logging
│   │   ├── errors.ts            # Error handling
│   │   └── metrics.ts           # Performance metrics
│   ├── services/                 # Core business logic
│   │   ├── taskLoader.ts        # YAML task loading
│   │   ├── llmClient.ts         # LLM provider integration
│   │   ├── taskRunner.ts        # Task execution engine
│   │   └── storage.ts           # SQLite persistence
│   ├── commands/                 # CLI command implementations
│   │   └── index.ts
│   ├── utils/                    # Helper functions
│   │   └── promptTemplate.ts    # Template processing
│   └── scripts/                  # Utility scripts
│       ├── seed.ts              # Database seeding
│       └── demo.ts              # Demo runner
├── tasks/                        # Task YAML definitions
│   ├── email-reply.yml
│   ├── summarize-markdown.yml
│   └── code-review.yml
├── tests/                        # Test files (*.test.ts)
├── logs/                         # Application logs
├── dist/                         # Compiled JavaScript
├── Dockerfile                    # Container definition
├── docker-compose.yml            # Docker orchestration
├── vitest.config.ts             # Test configuration
├── tsconfig.json                # TypeScript configuration
├── .env.example                 # Environment template
└── README.md                     # This file
```

## Creating Custom Tasks

1. **Create a YAML file** in `tasks/` directory:

```yaml
id: my-custom-task
name: My Custom Task
description: What this task does
promptTemplate: |
  Your prompt here with {{variable}} placeholders.
  Use {{input}} for user input.
  Multiple variables: {{var1}}, {{var2}}
tools:
  - tool_name_1
  - tool_name_2
config:
  provider: openai  # or anthropic
  model: gpt-4      # or claude-3-5-sonnet-20241022
  maxTokens: 2000
  temperature: 0.7
```

2. **Run your task**:

```bash
agent run my-custom-task --input '{"variable": "value"}'
```

## Testing

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Generate coverage report
npm run test:coverage
```

### Test Coverage

- **Unit Tests**: Schema validation, prompt processing
- **Integration Tests**: Storage, task loading, execution
- **Service Tests**: LLM client, task runner

## Logging and Monitoring

### Log Files

- `logs/combined.log` - All logs
- `logs/error.log` - Error logs only

### Log Levels

Set via `LOG_LEVEL` environment variable:
- `error` - Errors only
- `warn` - Warnings and errors
- `info` - General information (default)
- `debug` - Detailed debugging

### Metrics

The system tracks:
- LLM request counts (success/failure)
- Response times
- Token usage
- Task execution duration

Access metrics via `metrics.printSummary()` or check logs.

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `OPENAI_API_KEY` | OpenAI API key | - |
| `ANTHROPIC_API_KEY` | Anthropic API key | - |
| `LOG_LEVEL` | Logging verbosity | `info` |
| `NODE_ENV` | Environment mode | `development` |

## Error Handling

The system includes comprehensive error handling:

- **ValidationError**: Invalid input or configuration
- **NotFoundError**: Task not found
- **ExternalServiceError**: LLM provider errors
- **TaskExecutionError**: Execution failures

All errors are logged with context and stack traces.

## Future Extensions

### Phase 3+ Ideas

- **Advanced Tools**: Implement actual tool calling (file system, web search, API calls)
- **Streaming Responses**: Real-time output for long-running tasks
- **Task Chaining**: Connect multiple tasks into workflows
- **Web UI**: Browser-based task management dashboard
- **Scheduled Execution**: Cron-like task scheduling
- **Plugin System**: Third-party extensions and custom providers
- **Multi-tenancy**: User/team isolation
- **Task Templates**: Pre-built task library
- **Webhooks**: Event-driven integrations
- **Rate Limiting**: API usage controls
- **Cost Tracking**: Token/cost analytics per task
- **Vector Storage**: RAG capabilities for context-aware tasks

### Integration Ideas

- **CI/CD Integration**: GitHub Actions, GitLab CI
- **Notification Systems**: Slack, Discord, email alerts
- **Monitoring**: Prometheus metrics, Grafana dashboards
- **Authentication**: OAuth2, API keys, JWT
- **Multi-model**: Support for more LLM providers (Gemini, Cohere, local models)

## Contributing

Contributions are welcome! Please:

1. Fork the repository
2. Create a feature branch
3. Add tests for new features
4. Ensure all tests pass
5. Submit a pull request

## License

MIT

## Support

- **Issues**: GitHub Issues
- **Documentation**: This README and inline code comments
- **Examples**: See `tasks/` directory for sample tasks

---

**Quick Start Checklist**:
- [ ] Install Node.js 20+
- [ ] Clone repository
- [ ] Run `npm install`
- [ ] Copy `.env.example` to `.env`
- [ ] Add API keys to `.env`
- [ ] Run `npm run build`
- [ ] Run `npm run db:seed`
- [ ] Run `npm run demo`
- [ ] Try `agent list` and `agent run`

Happy task automation! 🚀
