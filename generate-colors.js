const fs = require('fs');
const path = require('path');

const tokensPath = path.join(__dirname, 'color-tokens.json');
const outputPath = path.join(__dirname, 'colors.css');

/**
 * Resolves a token value that might be an alias (e.g., "{color.palette.primary.100}")
 * @param {Object} rootObj The entire JSON object
 * @param {string} value The value to resolve
 * @returns {string} The resolved value
 */
function resolveValue(rootObj, value) {
  if (typeof value !== 'string' || !value.startsWith('{')) {
    return value;
  }

  const pathStr = value.replace(/[{}]/g, '');
  const parts = pathStr.split('.');
  let current = rootObj;

  for (const part of parts) {
    if (current[part] === undefined) {
      console.warn(`Warning: Could not resolve path "${pathStr}"`);
      return value;
    }
    current = current[part];
  }

  // If the resolved value is also an alias, resolve it recursively
  if (typeof current === 'string' && current.startsWith('{')) {
    return resolveValue(rootObj, current);
  }

  return current;
}

/**
 * Converts a camelCase string to kebab-case
 * @param {string} str 
 * @returns {string}
 */
function toKebabCase(str) {
  return str.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
}

try {
  console.log(`Reading tokens from: ${tokensPath}`);
  const tokens = JSON.parse(fs.readFileSync(tokensPath, 'utf8'));
  
  if (!tokens.color || !tokens.color.role) {
    throw new Error('Invalid token structure: expected tokens.color.role');
  }

  let cssOutput = '/* Generated Color Variables from color-tokens.json */\n\n';

  // Process Light Mode
  cssOutput += ':root {\n';
  const lightRoles = tokens.color.role.light;
  for (const [role, value] of Object.entries(lightRoles)) {
    const resolvedValue = resolveValue(tokens, value);
    cssOutput += `  --color-${toKebabCase(role)}: ${resolvedValue};\n`;
  }
  cssOutput += '}\n\n';

  // Process Dark Mode
  cssOutput += '[data-theme="dark"] {\n';
  const darkRoles = tokens.color.role.dark;
  for (const [role, value] of Object.entries(darkRoles)) {
    const resolvedValue = resolveValue(tokens, value);
    cssOutput += `  --color-${toKebabCase(role)}: ${resolvedValue};\n`;
  }
  cssOutput += '}\n';

  fs.writeFileSync(outputPath, cssOutput);
  console.log(`Successfully generated: ${outputPath}`);

} catch (error) {
  console.error('Error generating CSS variables:', error.message);
  process.exit(1);
}
