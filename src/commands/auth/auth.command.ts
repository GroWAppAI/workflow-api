import { Command } from 'commander';
import inquirer from 'inquirer';
import { program, apiService, output, configService } from '../../index';

const authCommand = new Command('auth')
  .description('Authentication commands')
  .addHelpText('after', `
Examples:
  nest-cli auth login
  nest-cli auth login admin password123
  nest-cli auth logout
  nest-cli auth token show
  nest-cli auth token validate
  `);

// Login command
authCommand
  .command('login')
  .description('Login with username and password')
  .argument('[username]', 'Username')
  .argument('[password]', 'Password')
  .action(async (username?: string, password?: string) => {
    try {
      let finalUsername = username;
      let finalPassword = password;

      // If credentials not provided, prompt for them
      if (!finalUsername || !finalPassword) {
        const answers = await inquirer.prompt([
          {
            type: 'input',
            name: 'username',
            message: 'Username:',
            default: finalUsername,
            validate: (input) => input.length > 0 ? true : 'Username is required'
          },
          {
            type: 'password',
            name: 'password',
            message: 'Password:',
            default: finalPassword,
            validate: (input) => input.length > 0 ? true : 'Password is required'
          }
        ]);

        finalUsername = answers.username;
        finalPassword = answers.password;
      }

      // Ensure we have valid credentials
      if (!finalUsername || !finalPassword) {
        output.error('Username and password are required');
        return;
      }

      output.printProgress('Logging in');
      const response = await apiService.login(finalUsername, finalPassword);
      output.clearProgress();

      if (response.status === 200 || response.status === 201) {
        output.success('Login successful');
        
        // Store token if provided
        if (response.data?.access_token) {
          configService.setToken(response.data.access_token);
          output.info('Token received and stored');
        } else if (response.data?.token) {
          configService.setToken(response.data.token);
          output.info('Token received and stored');
        } else {
          output.warning('No token received in response');
        }
      } else {
        output.printError(response);
      }
    } catch (error: any) {
      output.clearProgress();
      output.error(`Login failed: ${error.message}`);
    }
  });

// Logout command
authCommand
  .command('logout')
  .description('Logout and clear stored token')
  .action(async () => {
    try {
      const token = configService.getToken();
      if (!token) {
        output.warning('No token stored to logout');
        return;
      }

      output.printProgress('Logging out');
      const response = await apiService.logout();
      
      output.clearProgress();
      if (response.status === 200 || response.status === 204) {
        output.success('Logout successful');
      } else {
        output.warning('Logout request failed, but clearing local token');
      }
      
      // Always clear the token locally
      configService.clearToken();
      output.info('Token cleared from local storage');
    } catch (error: any) {
      output.clearProgress();
      output.warning('Logout request failed, but clearing local token');
      configService.clearToken();
      output.info('Token cleared from local storage');
    }
  });

// Token command
authCommand
  .command('token')
  .description('Token management')
  .argument('[action]', 'Action (show|validate|refresh)', 'show')
  .action(async (action: string) => {
    try {
      switch (action) {
        case 'show':
          const token = configService.getToken();
          if (token) {
            output.info('Current token:');
            console.log(token.substring(0, 50) + '...');
            output.info(`Token length: ${token.length} characters`);
          } else {
            output.warning('No token stored');
          }
          break;

        case 'validate':
          const storedToken = configService.getToken();
          if (!storedToken) {
            output.error('No token stored to validate');
            return;
          }

          output.printProgress('Validating token');
          const response = await apiService.validateToken();
          output.clearProgress();
          
          if (response.status === 200) {
            output.success('Token is valid');
            if (response.data) {
              output.info('Token details:');
              output.print(response.data);
            }
          } else {
            output.error('Token is invalid or expired');
            configService.clearToken();
            output.info('Token cleared from storage');
          }
          break;

        case 'refresh':
          output.error('Token refresh not implemented yet');
          break;

        default:
          output.error(`Unknown action: ${action}`);
          output.info('Available actions: show, validate, refresh');
          break;
      }
    } catch (error: any) {
      output.clearProgress();
      output.error(`Token operation failed: ${error.message}`);
    }
  });

program.addCommand(authCommand); 