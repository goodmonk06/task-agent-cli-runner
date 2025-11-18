# Task Agent CLI Runner

A powerful CLI-based AI task agent runner that allows you to define tasks in YAML and execute them using LLM-powered agents (OpenAI or Anthropic). All task runs are logged locally for easy tracking and history review.

## Features

- Define tasks using simple YAML files
- Support for both OpenAI and Anthropic LLM providers
- Local storage of task run history using SQLite
- Template-based prompts with variable substitution
- Tool interface for future extensibility
- Easy-to-use CLI commands

## Installation

```bash
# Clone the repository
git clone https://github.com/yourusername/task-agent-cli-runner.git
cd task-agent-cli-runner

# Install dependencies
npm install

# Build the project
npm run build

# (Optional) Link for global usage
npm link
```

## Setup

Set up your API keys as environment variables:

```bash
# For OpenAI
export OPENAI_API_KEY="your-openai-api-key"

# For Anthropic
export ANTHROPIC_API_KEY="your-anthropic-api-key"
```

Or create a `.env` file in the project root:

```
OPENAI_API_KEY=your-openai-api-key
ANTHROPIC_API_KEY=your-anthropic-api-key
```

## Usage

### Create a Sample Task

```bash
agent init-task [task-name]
```

This creates a sample YAML file in the `tasks/` directory.

Example:
```bash
agent init-task my-first-task
# Creates: tasks/my-first-task.yml
```

### List All Tasks

```bash
agent list
```

Output:
```
Found 3 task(s):

  Summarize Markdown (summarize-markdown)
    Description: Summarize the content of a markdown file into key points
    Tools: file_reader, text_analyzer
    Provider: openai

  Email Reply Generator (email-reply)
    Description: Generate professional email reply drafts based on the incoming email
    Tools: email_formatter, tone_analyzer
    Provider: anthropic
```

### Run a Task

```bash
agent run <task-name> --input '{"key": "value"}'
```

Example with markdown summarization:
```bash
agent run summarize-markdown --input '{
  "content": "# My Project\n\nThis is a great project that does amazing things..."
}'
```

Example with email reply generation:
```bash
agent run email-reply --input '{
  "from": "john@example.com",
  "subject": "Meeting Request",
  "body": "Hi, I would like to schedule a meeting next week to discuss the project.",
  "context": "Accept the meeting and suggest Tuesday at 2pm"
}'
```

### View Task History

```bash
agent history <task-name> [--limit <number>]
```

Example:
```bash
agent history email-reply --limit 5
```

Output:
```
Run history for Email Reply Generator (last 3 runs):

1. Run ID: a1b2c3d4-e5f6-7890-abcd-ef1234567890
   Status: completed
   Started: 11/18/2025, 10:30:45 AM
   Duration: 2.34s
   Input: {"from":"john@example.com","subject":"Meeting Request",...}
   Output: Dear John,

Thank you for reaching out. I would be happy to meet with you...
```

## Task Definition Format

Tasks are defined in YAML files in the `tasks/` directory. Here's the structure:

```yaml
id: unique-task-id
name: Human Readable Task Name
description: What this task does
promptTemplate: |
  Your prompt here with {{variable}} placeholders
  The variables will be replaced with values from the input JSON.

  Example: Hello {{name}}, your email is {{email}}.
tools:
  - tool_name_1
  - tool_name_2
config:
  provider: openai  # or anthropic
  model: gpt-4      # optional, defaults based on provider
  maxTokens: 1000   # optional
  temperature: 0.7  # optional
```

### Template Variables

Use `{{variableName}}` in your `promptTemplate` to insert values from the input JSON:

```yaml
promptTemplate: |
  Summarize this text: {{text}}
  Focus on: {{focus_area}}
```

When running:
```bash
agent run task-name --input '{"text": "Long text...", "focus_area": "main points"}'
```

## Example Tasks

### 1. Summarize Markdown Files

**File:** `tasks/summarize-markdown.yml`

```yaml
id: summarize-markdown
name: Summarize Markdown
description: Summarize the content of a markdown file into key points
promptTemplate: |
  You are a helpful assistant that summarizes markdown documents.

  Please read the following markdown content and provide a concise summary with the key points:

  {{content}}

  Provide a summary in the following format:
  - Main topic: [topic]
  - Key points: [bullet list of 3-5 key points]
  - Conclusion: [brief conclusion]
tools:
  - file_reader
  - text_analyzer
config:
  provider: openai
  model: gpt-4
  maxTokens: 1000
  temperature: 0.5
```

**Usage:**
```bash
agent run summarize-markdown --input '{
  "content": "# Project Overview\n\nThis project implements a task runner..."
}'
```

### 2. Generate Email Replies

**File:** `tasks/email-reply.yml`

```yaml
id: email-reply
name: Email Reply Generator
description: Generate professional email reply drafts
promptTemplate: |
  You are a professional email assistant. Generate a polite and professional reply draft.

  Original Email:
  From: {{from}}
  Subject: {{subject}}

  {{body}}

  Context/Instructions: {{context}}

  Please generate a reply that:
  - Is professional and courteous
  - Addresses all points raised
  - Follows the context/instructions provided
tools:
  - email_formatter
  - tone_analyzer
config:
  provider: anthropic
  model: claude-3-5-sonnet-20241022
  maxTokens: 1500
  temperature: 0.7
```

**Usage:**
```bash
agent run email-reply --input '{
  "from": "client@company.com",
  "subject": "Project Update Request",
  "body": "Could you provide an update on the current status?",
  "context": "Provide a brief positive update, mention we are on track"
}'
```

### 3. Code Review Assistant

**File:** `tasks/code-review.yml`

```yaml
id: code-review
name: Code Review Assistant
description: Review code and provide feedback
promptTemplate: |
  You are an experienced software engineer performing a code review.

  Language: {{language}}

  Code to review:
  ```
  {{code}}
  ```

  Please provide a detailed code review covering:
  1. Code quality and readability
  2. Potential bugs or issues
  3. Performance considerations
  4. Best practices and improvements
  5. Security concerns
config:
  provider: openai
  model: gpt-4
  maxTokens: 2000
  temperature: 0.3
```

**Usage:**
```bash
agent run code-review --input '{
  "language": "javascript",
  "code": "function add(a, b) { return a + b; }"
}'
```

## Storage

Task runs are stored in `task-runs.db` (SQLite database) in your project root. This includes:

- Run ID and metadata
- Input parameters
- Output text
- Execution logs
- Start/finish timestamps
- Status (running/completed/failed)

## Development

```bash
# Run in development mode
npm run dev

# Build TypeScript
npm run build

# Watch mode (auto-rebuild)
npm run watch
```

## Project Structure

```
task-agent-cli-runner/
├── src/
│   ├── cli.ts                 # CLI entry point
│   ├── types/
│   │   └── index.ts           # TypeScript type definitions
│   ├── services/
│   │   ├── taskLoader.ts      # YAML task loader
│   │   ├── llmClient.ts       # LLM client wrapper (OpenAI/Anthropic)
│   │   ├── taskRunner.ts      # Task execution engine
│   │   └── storage.ts         # SQLite storage layer
│   ├── commands/
│   │   └── index.ts           # CLI command implementations
│   └── utils/
│       └── promptTemplate.ts  # Template processing utilities
├── tasks/                      # Task definition YAML files
│   ├── summarize-markdown.yml
│   ├── email-reply.yml
│   └── code-review.yml
├── package.json
├── tsconfig.json
└── README.md
```

## Tech Stack

- **Node.js + TypeScript**: Core runtime and language
- **Commander.js**: CLI framework
- **OpenAI SDK**: OpenAI API integration
- **Anthropic SDK**: Claude API integration
- **better-sqlite3**: Local SQLite database
- **js-yaml**: YAML parsing

## Future Enhancements

- Actual tool implementation (currently tools are just logged)
- Streaming responses for real-time output
- Web UI for task management
- Task chaining and workflows
- Scheduled task execution
- Export/import task definitions
- Plugin system for custom tools

## License

MIT

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.
