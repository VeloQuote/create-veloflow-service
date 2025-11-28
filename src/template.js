const fs = require('fs-extra');
const path = require('path');

const FILE_REPLACEMENTS = {
  // Files to process for placeholder replacement
  'lambda_handler.py': true,
  'serverless.yml': true,
  'template.yaml': true,
  'package.json': true,
  'deploy_lambda.sh': true,
  '.env.sample': true,
  'README.md': true,
  'veloflow.json': true,
};

async function processTemplate(targetDir, config) {
  // Generate replacements map
  const replacements = generateReplacements(config);

  // Process each file
  for (const [file, shouldProcess] of Object.entries(FILE_REPLACEMENTS)) {
    if (shouldProcess) {
      const filePath = path.join(targetDir, file);
      if (await fs.pathExists(filePath)) {
        await replaceInFile(filePath, replacements);
      }
    }
  }

  // Remove GitHub Actions if disabled
  if (!config.enableGithubActions) {
    await fs.remove(path.join(targetDir, '.github'));
  }

  // Add AI dependencies if needed
  if (config.useAI) {
    await addAIDependencies(targetDir, config.aiProvider);
  }

  // Update serverless.yml memory and timeout
  await updateServerlessConfig(targetDir, {
    memorySize: config.memorySize,
    timeout: config.timeout,
  });

  // Update veloflow.json
  await updateVeloflowJson(targetDir, config);
}

function generateReplacements(config) {
  const serviceType = config.customServiceType || config.serviceType;
  const serviceId = `${config.serviceName}-v1`;

  // Map format names to simple values
  const formatMap = {
    'PDF': 'pdf',
    'Excel (XLSX)': 'xlsx',
    'CSV': 'csv',
    'JSON': 'json',
    'Image': 'image',
    'Text': 'text',
    'Any': 'any'
  };

  const inputFormat = formatMap[config.inputFormat] || 'any';
  const outputFormat = formatMap[config.outputFormat] || 'any';

  return {
    'service-template': config.serviceName,
    'service-template-v1': serviceId,
    'SERVICE_ID = "service-template-v1"': `SERVICE_ID = "${serviceId}"`,
    'VeloFlow Service Template': config.description,
    'Template service': config.description,
    'A VeloFlow Lambda service': config.description,
  };
}

async function replaceInFile(filePath, replacements) {
  let content = await fs.readFile(filePath, 'utf-8');

  for (const [search, replace] of Object.entries(replacements)) {
    content = content.replace(new RegExp(escapeRegex(search), 'g'), replace);
  }

  await fs.writeFile(filePath, content, 'utf-8');
}

function escapeRegex(string) {
  return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function addAIDependencies(targetDir, provider) {
  const requirementsPath = path.join(targetDir, 'requirements.txt');
  let content = await fs.readFile(requirementsPath, 'utf-8');

  const dependencies = {
    'Anthropic (Claude)': 'anthropic>=0.18.0',
    'OpenAI': 'openai>=1.0.0',
    'AWS Bedrock': '# Bedrock is included in boto3',
  };

  const dependency = dependencies[provider];
  if (dependency) {
    // Check if dependency is already installed (not commented out)
    const depName = dependency.split('>=')[0];
    const isAlreadyInstalled = new RegExp(`^\\s*${depName}>=`, 'm').test(content);

    if (!isAlreadyInstalled) {
      content += `\n# AI Provider\n${dependency}\n`;
      await fs.writeFile(requirementsPath, content, 'utf-8');
    }
  }
}

async function updateServerlessConfig(targetDir, { memorySize, timeout }) {
  const serverlessPath = path.join(targetDir, 'serverless.yml');
  if (!(await fs.pathExists(serverlessPath))) {
    return;
  }

  let content = await fs.readFile(serverlessPath, 'utf-8');

  content = content.replace(/memorySize:\s*\d+/, `memorySize: ${memorySize}`);
  content = content.replace(/timeout:\s*\d+/, `timeout: ${timeout}`);

  await fs.writeFile(serverlessPath, content, 'utf-8');
}

async function updateVeloflowJson(targetDir, config) {
  const veloflowPath = path.join(targetDir, 'veloflow.json');
  if (!(await fs.pathExists(veloflowPath))) {
    return;
  }

  const veloflow = await fs.readJson(veloflowPath);

  // Map format names to simple values
  const formatMap = {
    'PDF': 'pdf',
    'Excel (XLSX)': 'xlsx',
    'CSV': 'csv',
    'JSON': 'json',
    'Image': 'image',
    'Text': 'text',
    'Any': 'any'
  };

  const inputFormat = formatMap[config.inputFormat] || 'any';
  const outputFormat = formatMap[config.outputFormat] || 'any';
  const serviceType = config.customServiceType || config.serviceType;

  // Update service metadata
  veloflow.service.name = config.serviceName;
  veloflow.service.display_name = config.description;
  veloflow.service.description = config.description;
  veloflow.service.type = serviceType;

  // Update Lambda configuration
  veloflow.lambda.memory_mb = config.memorySize;
  veloflow.lambda.timeout_seconds = config.timeout;

  // Update capabilities
  veloflow.capabilities.description = config.description;
  veloflow.capabilities.supported_input_formats = [inputFormat];
  veloflow.capabilities.supported_output_formats = [outputFormat];

  if (config.useAI) {
    veloflow.capabilities.features.ai_powered = true;
    if (!veloflow.dependencies.external_apis) {
      veloflow.dependencies.external_apis = [];
    }
    veloflow.dependencies.external_apis.push(config.aiProvider);
  }

  // Update metadata
  const now = new Date().toISOString();
  veloflow.metadata.created = now;
  veloflow.metadata.updated = now;

  await fs.writeJson(veloflowPath, veloflow, { spaces: 2 });
}

module.exports = { processTemplate };
