import { Command } from 'commander';
import inquirer from 'inquirer';
import { program, configService, output } from '../../index';

const configCommand = new Command('config')
  .description('Configuration management')
  .addHelpText('after', `
Examples:
  nest-cli config list
  nest-cli config get base-url
  nest-cli config set base-url http://localhost:3000
  nest-cli config set keycloak-url https://keycloak.getapp.sh
  nest-cli config set output-format json
  `);

// List all config
configCommand
  .command('list')
  .description('List all configuration values')
  .action(() => {
    const config = configService.getAll();
    output.info('Current configuration:');
    output.print(config);
  });

// Get specific config
configCommand
  .command('get')
  .description('Get a specific configuration value')
  .argument('<key>', 'Configuration key')
  .action((key: string) => {
    if (configService.has(key as any)) {
      const value = configService.get(key as any);
      output.info(`${key}: ${value}`);
    } else {
      output.error(`Configuration key '${key}' not found`);
    }
  });

// Set config
configCommand
  .command('set')
  .description('Set a configuration value')
  .argument('<key>', 'Configuration key')
  .argument('[value]', 'Configuration value')
  .action(async (key: string, value?: string) => {
    let finalValue = value;

    // If value not provided, prompt for it
    if (!finalValue) {
      const answers = await inquirer.prompt([
        {
          type: 'input',
          name: 'value',
          message: `Enter value for ${key}:`,
          validate: (input) => input.length > 0 ? true : 'Value is required'
        }
      ]);
      finalValue = answers.value;
    }

    try {
      configService.set(key as any, finalValue);
      output.success(`Configuration '${key}' set to '${finalValue}'`);
    } catch (error: any) {
      output.error(`Failed to set configuration: ${error.message}`);
    }
  });

// Reset config
configCommand
  .command('reset')
  .description('Reset configuration to defaults')
  .action(async () => {
    const answers = await inquirer.prompt([
      {
        type: 'confirm',
        name: 'confirm',
        message: 'Are you sure you want to reset all configuration to defaults?',
        default: false
      }
    ]);

    if (answers.confirm) {
      configService.clear();
      output.success('Configuration reset to defaults');
    } else {
      output.info('Configuration reset cancelled');
    }
  });

// Interactive config setup
configCommand
  .command('setup')
  .description('Interactive configuration setup')
  .action(async () => {
    output.info('Interactive configuration setup\n');

    const answers = await inquirer.prompt([
      {
        type: 'input',
        name: 'baseUrl',
        message: 'API Base URL:',
        default: configService.getBaseUrl(),
        validate: (input) => {
          try {
            new URL(input);
            return true;
          } catch {
            return 'Please enter a valid URL';
          }
        }
      },
      {
        type: 'input',
        name: 'keycloakUrl',
        message: 'Keycloak URL:',
        default: configService.getKeycloakUrl(),
        validate: (input) => {
          try {
            new URL(input);
            return true;
          } catch {
            return 'Please enter a valid URL';
          }
        }
      },
      {
        type: 'input',
        name: 'keycloakRealm',
        message: 'Keycloak Realm:',
        default: configService.getKeycloakRealm()
      },
      {
        type: 'input',
        name: 'keycloakClientId',
        message: 'Keycloak Client ID:',
        default: configService.getKeycloakClientId()
      },
      {
        type: 'list',
        name: 'outputFormat',
        message: 'Default output format:',
        choices: ['table', 'json', 'csv'],
        default: configService.getOutputFormat()
      }
    ]);

    try {
      configService.setAll(answers);
      output.success('Configuration setup completed');
      output.info('Current configuration:');
      output.print(configService.getAll());
    } catch (error: any) {
      output.error(`Configuration setup failed: ${error.message}`);
    }
  });

program.addCommand(configCommand); 