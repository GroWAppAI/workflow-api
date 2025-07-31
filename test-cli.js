#!/usr/bin/env node

// Simple test script to verify CLI functionality
const { program, configService, apiService, output } = require('./dist-cli/index.js');

console.log('🧪 Testing CLI Functionality\n');

// Test 1: Configuration
console.log('1. Testing Configuration...');
try {
  const config = configService.getAll();
  console.log('✅ Configuration loaded successfully');
  console.log(`   Base URL: ${config.baseUrl}`);
  console.log(`   Output Format: ${config.outputFormat}`);
} catch (error) {
  console.log('❌ Configuration test failed:', error.message);
}

// Test 2: Output Utility
console.log('\n2. Testing Output Utility...');
try {
  output.success('Success message test');
  output.error('Error message test');
  output.warning('Warning message test');
  output.info('Info message test');
  console.log('✅ Output utility working correctly');
} catch (error) {
  console.log('❌ Output utility test failed:', error.message);
}

// Test 3: API Service
console.log('\n3. Testing API Service...');
try {
  const baseUrl = apiService.client.defaults.baseURL;
  console.log(`✅ API Service initialized with base URL: ${baseUrl}`);
} catch (error) {
  console.log('❌ API Service test failed:', error.message);
}

// Test 4: Command Structure
console.log('\n4. Testing Command Structure...');
try {
  const commands = program.commands;
  console.log(`✅ Found ${commands.length} commands:`);
  commands.forEach(cmd => {
    console.log(`   - ${cmd.name()}: ${cmd.description()}`);
  });
} catch (error) {
  console.log('❌ Command structure test failed:', error.message);
}

// Test 5: Help Generation
console.log('\n5. Testing Help Generation...');
try {
  const helpText = program.helpInformation();
  if (helpText && helpText.length > 0) {
    console.log('✅ Help generation working correctly');
  } else {
    console.log('❌ Help generation failed');
  }
} catch (error) {
  console.log('❌ Help generation test failed:', error.message);
}

console.log('\n🎉 CLI Test Complete!');
console.log('\nTo use the CLI:');
console.log('  node dist-cli/index.js --help');
console.log('  node dist-cli/index.js config list');
console.log('  node dist-cli/index.js auth token show');
console.log('  node dist-cli/index.js health'); 