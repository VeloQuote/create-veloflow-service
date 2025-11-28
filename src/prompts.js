const validateNpmPackageName = require('validate-npm-package-name');

function validateServiceName(name) {
  if (!name) {
    return 'Service name is required';
  }

  if (!/^[a-z0-9-]+$/.test(name)) {
    return 'Service name must be lowercase with hyphens (e.g., pdf-processor)';
  }

  const npmValidation = validateNpmPackageName(name);
  if (!npmValidation.validForNewPackages) {
    return `Invalid service name: ${npmValidation.errors?.[0] || 'must be valid npm package'}`;
  }

  return true;
}

const prompts = [
  {
    type: 'input',
    name: 'description',
    message: 'Service description:',
    default: 'A VeloFlow Lambda service',
  },
  {
    type: 'list',
    name: 'serviceType',
    message: 'Service type:',
    choices: [
      { name: 'PDF Processor', value: 'pdf_processor' },
      { name: 'Excel Processor', value: 'excel_processor' },
      { name: 'Financial Analyzer', value: 'financial_analyzer' },
      { name: 'Data Formatter', value: 'formatter' },
      { name: 'Document Analyzer', value: 'document_analyzer' },
      { name: 'Custom', value: 'custom' },
    ],
  },
  {
    type: 'input',
    name: 'customServiceType',
    message: 'Enter custom service type:',
    when: (answers) => answers.serviceType === 'custom',
    validate: (input) => (input ? true : 'Service type is required'),
  },
  {
    type: 'list',
    name: 'inputFormat',
    message: 'Primary input format:',
    choices: ['PDF', 'Excel (XLSX)', 'CSV', 'JSON', 'Image', 'Text', 'Any'],
  },
  {
    type: 'list',
    name: 'outputFormat',
    message: 'Primary output format:',
    choices: ['Excel (XLSX)', 'JSON', 'PDF', 'CSV', 'Text', 'Any'],
  },
  {
    type: 'confirm',
    name: 'useAI',
    message: 'Does this service use AI/ML (e.g., Claude, OpenAI)?',
    default: false,
  },
  {
    type: 'list',
    name: 'aiProvider',
    message: 'Which AI provider?',
    choices: ['Anthropic (Claude)', 'OpenAI', 'AWS Bedrock', 'Other'],
    when: (answers) => answers.useAI,
  },
  {
    type: 'number',
    name: 'memorySize',
    message: 'Lambda memory size (MB):',
    default: 3008,
    validate: (input) => {
      if (input < 128 || input > 10240) {
        return 'Memory must be between 128 and 10240 MB';
      }
      return true;
    },
  },
  {
    type: 'number',
    name: 'timeout',
    message: 'Lambda timeout (seconds):',
    default: 900,
    validate: (input) => {
      if (input < 1 || input > 900) {
        return 'Timeout must be between 1 and 900 seconds';
      }
      return true;
    },
  },
  {
    type: 'confirm',
    name: 'enableGithubActions',
    message: 'Set up GitHub Actions CI/CD?',
    default: true,
  },
];

module.exports = { prompts, validateServiceName };
