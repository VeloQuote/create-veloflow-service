const { program } = require('commander');
const chalk = require('chalk');
const inquirer = require('inquirer');
const ora = require('ora');
const path = require('path');
const fs = require('fs-extra');
const { prompts, validateServiceName } = require('./prompts');
const { processTemplate } = require('./template');
const { initGit, createInitialCommit } = require('./git');
const { installDependencies } = require('./utils');

const TEMPLATE_REPO = 'VeloQuote/service-template';

async function main() {
  program
    .name('create-veloflow-service')
    .description('Create a new VeloFlow Lambda service')
    .argument('[service-name]', 'Name of the service to create')
    .option('-t, --template <url>', 'Custom template repository')
    .option('--skip-install', 'Skip dependency installation')
    .option('--skip-git', 'Skip git initialization')
    .parse(process.argv);

  const options = program.opts();
  let serviceName = program.args[0];

  // Welcome message
  console.log();
  console.log(chalk.bold.cyan('🚀 VeloFlow Service Generator'));
  console.log(chalk.gray('   Create production-ready Lambda services'));
  console.log();

  // Get service name if not provided
  if (!serviceName) {
    const { name } = await inquirer.prompt([
      {
        type: 'input',
        name: 'name',
        message: 'Service name:',
        validate: validateServiceName,
      },
    ]);
    serviceName = name;
  } else {
    const validation = validateServiceName(serviceName);
    if (validation !== true) {
      console.error(chalk.red(`Error: ${validation}`));
      process.exit(1);
    }
  }

  const targetDir = path.resolve(process.cwd(), serviceName);

  // Check if directory already exists
  if (fs.existsSync(targetDir)) {
    console.error(chalk.red(`Error: Directory "${serviceName}" already exists`));
    process.exit(1);
  }

  // Prompt for service configuration
  console.log();
  console.log(chalk.bold('Service Configuration'));
  console.log(chalk.gray('Answer a few questions to customize your service:\n'));

  const config = await inquirer.prompt(prompts);

  // Download template
  const spinner = ora('Downloading service template...').start();
  try {
    const degit = require('degit');
    const emitter = degit(options.template || TEMPLATE_REPO, {
      cache: false,
      force: true,
    });

    await emitter.clone(targetDir);
    spinner.succeed('Template downloaded');
  } catch (error) {
    spinner.fail('Failed to download template');
    console.error(chalk.red(error.message));
    console.log();
    console.log(chalk.yellow('Tip: Make sure you have internet connection'));
    console.log(chalk.yellow('     and the template repository is accessible'));
    process.exit(1);
  }

  // Process template files
  spinner.start('Customizing template...');
  try {
    await processTemplate(targetDir, {
      serviceName,
      ...config,
    });
    spinner.succeed('Template customized');
  } catch (error) {
    spinner.fail('Failed to customize template');
    console.error(chalk.red(error.message));
    process.exit(1);
  }

  // Initialize git
  if (!options.skipGit) {
    spinner.start('Initializing git repository...');
    try {
      await initGit(targetDir);
      await createInitialCommit(targetDir);
      spinner.succeed('Git repository initialized');
    } catch (error) {
      spinner.warn('Git initialization failed (optional)');
    }
  }

  // Install dependencies
  if (!options.skipInstall) {
    spinner.start('Installing Node.js dependencies...');
    try {
      await installDependencies(targetDir, 'npm');
      spinner.succeed('Node.js dependencies installed');
    } catch (error) {
      spinner.warn('Failed to install Node.js dependencies');
      console.log(chalk.yellow('  Run "npm install" manually in the service directory'));
    }

    spinner.start('Installing Python dependencies...');
    try {
      await installDependencies(targetDir, 'pip');
      spinner.succeed('Python dependencies installed');
    } catch (error) {
      spinner.warn('Failed to install Python dependencies');
      console.log(chalk.yellow('  Run "pip install -r requirements.txt" manually'));
    }
  }

  // Success message
  console.log();
  console.log(chalk.green.bold('✅ Service created successfully!'));
  console.log();
  console.log(chalk.bold('📁 Location:'));
  console.log(chalk.cyan(`   ${targetDir}`));
  console.log();
  console.log(chalk.bold('🚀 Next steps:'));
  console.log();
  console.log(chalk.cyan(`  cd ${serviceName}`));
  console.log(chalk.cyan('  code .'));
  console.log();
  console.log(chalk.bold('📝 Implement your service:'));
  console.log(chalk.gray('  1. Open lambda_handler.py'));
  console.log(chalk.gray('  2. Replace the process_file() function with your logic'));
  console.log(chalk.gray('  3. Update veloflow.json with your service details'));
  console.log(chalk.gray('  4. Add any dependencies to requirements.txt'));
  console.log(chalk.gray('  5. Test locally: pytest tests/'));
  console.log();
  console.log(chalk.bold('☁️  Deploy to AWS:'));
  console.log(chalk.gray('  npm run deploy:dev'));
  console.log();
  console.log(chalk.bold('📚 Documentation:'));
  console.log(chalk.gray('  README.md - Service documentation'));
  console.log(chalk.gray('  .github/workflows/README.md - CI/CD guide'));
  console.log(chalk.gray('  veloflow.json - Service metadata'));
  console.log();
  console.log(chalk.bold('🔗 Register with VeloFlow:'));
  console.log(chalk.gray('  cd ~/git/VeloFlow'));
  console.log(chalk.gray(`  python3 scripts/services/register_service.py ~/${serviceName} --stage dev`));
  console.log();
}

main().catch((error) => {
  console.error(chalk.red('Fatal error:'), error);
  process.exit(1);
});
