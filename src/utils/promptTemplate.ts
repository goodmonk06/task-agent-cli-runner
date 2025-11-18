/**
 * Process a prompt template by replacing {{variable}} placeholders with values from input
 */
export function processPromptTemplate(template: string, input: Record<string, any>): string {
  let result = template;

  // Replace {{variable}} with values from input
  const regex = /\{\{(\w+)\}\}/g;
  result = result.replace(regex, (match, variable) => {
    if (variable in input) {
      const value = input[variable];
      // If value is an object, stringify it
      return typeof value === 'object' ? JSON.stringify(value, null, 2) : String(value);
    }
    return match; // Keep placeholder if variable not found
  });

  return result;
}
