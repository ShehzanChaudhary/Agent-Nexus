import type { AgentProvider } from '../types'

export const providerLabel: Record<AgentProvider, string> = {
  'aws-bedrock': 'AWS Bedrock',
  'azure-ai-foundry': 'Azure AI Foundry',
  openai: 'OpenAI',
  custom: 'Custom / Self-hosted',
}
