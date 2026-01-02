import { Injectable } from '@angular/core';

export interface OpenRouterResponse {
  id: string;
  choices: {
    finish_reason: string;
    message: {
      role: string;
      content: string;
    };
  }[];
  usage?: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

export interface ClassificationRequest {
  skills: string[];
  categories: string[];
}

export interface ClassificationResult {
  [skill: string]: string;
}

@Injectable({
  providedIn: 'root'
})
export class OpenRouterService {
  private readonly apiUrl = 'https://openrouter.ai/api/v1/chat/completions';
  private readonly defaultModel = 'openai/gpt-3.5-turbo';

  constructor() {}

  async classifySkills(
    request: ClassificationRequest, 
    apiKey: string,
    model: string = this.defaultModel
  ): Promise<ClassificationResult> {
    if (!apiKey.trim()) {
      throw new Error('OpenRouter API key is required');
    }

    if (!request.skills.length) {
      return {};
    }

    if (!request.categories.length) {
      throw new Error('At least one category must be provided for classification');
    }

    const prompt = this.buildClassificationPrompt(request.skills, request.categories);
    
    console.log('🚀 OpenRouter Classification Request:', {
      model: model,
      skillCount: request.skills.length,
      skills: request.skills,
      categories: request.categories,
      promptLength: prompt.length
    });
    
    try {
      const response = await this.makeApiRequest(prompt, apiKey, model);
      console.log('✅ OpenRouter API Response received:', {
        id: response.id,
        choices: response.choices?.length || 0,
        usage: response.usage,
        finishReason: response.choices?.[0]?.finish_reason
      });
      
      const result = this.parseClassificationResponse(response, request.skills, request.categories);
      console.log('✅ Parsed Classification Result:', result);
      
      return result;
    } catch (error) {
      console.error('❌ OpenRouter API error:', error);
      throw this.handleApiError(error);
    }
  }

  private buildClassificationPrompt(skills: string[], categories: string[]): string {
    return `You are a skill classification assistant. Your task is to classify the given skills into one of the provided categories.

Available categories: ${categories.join(', ')}

Skills to classify: ${skills.join(', ')}

Rules:
1. Return ONLY a valid JSON object
2. Each skill must be assigned to exactly one category
3. Use the exact skill names as keys
4. Use the exact category names as values
5. If a skill doesn't clearly fit any category, use the most appropriate one
6. Do not add explanations or additional text

Example format:
{
  "JavaScript": "Programming Languages",
  "Project Management": "Management"
}

Classify these skills:`;
  }

  private async makeApiRequest(prompt: string, apiKey: string, model: string): Promise<OpenRouterResponse> {
    const requestBody = {
      model: model,
      messages: [
        {
          role: 'user',
          content: prompt
        }
      ],
      response_format: { type: 'json_object' },
      temperature: 0.1,
      max_tokens: 1000
    };

    const headers = {
      'Authorization': `Bearer ${apiKey.substring(0, 8)}...${apiKey.substring(apiKey.length - 4)}`, // Masked for logging
      'Content-Type': 'application/json',
      'HTTP-Referer': window.location.origin,
      'X-Title': 'Skill Classifier App'
    };

    console.log('📤 OpenRouter API Request Details:', {
      url: this.apiUrl,
      method: 'POST',
      headers: headers,
      body: {
        model: requestBody.model,
        messages: [{
          role: requestBody.messages[0].role,
          content: requestBody.messages[0].content.substring(0, 200) + '...' // Truncated for readability
        }],
        response_format: requestBody.response_format,
        temperature: requestBody.temperature,
        max_tokens: requestBody.max_tokens
      }
    });

    console.log('📝 Full Prompt Being Sent:', requestBody.messages[0].content);

    const actualHeaders = {
      'Authorization': `Bearer ${apiKey}`, // Use real key for actual request
      'Content-Type': 'application/json',
      'HTTP-Referer': window.location.origin,
      'X-Title': 'Skill Classifier App'
    };

    const response = await fetch(this.apiUrl, {
      method: 'POST',
      headers: actualHeaders,
      body: JSON.stringify(requestBody)
    });

    console.log('📥 Raw API Response Status:', response.status, response.statusText);

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
      console.error('❌ API Error Response:', errorData);
      throw new Error(`API request failed: ${response.status} - ${errorData.error?.message || response.statusText}`);
    }

    const jsonResponse = await response.json();
    console.log('📥 Raw API Response JSON:', jsonResponse);
    
    return jsonResponse;
  }

  private parseClassificationResponse(
    response: OpenRouterResponse, 
    originalSkills: string[], 
    validCategories: string[]
  ): ClassificationResult {
    const content = response.choices[0]?.message?.content;
    
    if (!content) {
      throw new Error('No content received from AI model');
    }

    try {
      const parsed = JSON.parse(content.trim());
      
      if (typeof parsed !== 'object' || parsed === null) {
        throw new Error('AI response is not a valid object');
      }

      const result: ClassificationResult = {};
      const validCategoriesLower = validCategories.map(c => c.toLowerCase());

      // Validate and normalize the response
      for (const skill of originalSkills) {
        const classification = parsed[skill];
        
        if (!classification) {
          // If skill not found in response, assign to first category as fallback
          result[skill] = validCategories[0];
          console.warn(`Skill "${skill}" not found in AI response, defaulting to "${validCategories[0]}"`);
          continue;
        }

        // Find matching category (case-insensitive)
        const matchedCategory = validCategories.find(
          cat => cat.toLowerCase() === classification.toLowerCase()
        );

        if (matchedCategory) {
          result[skill] = matchedCategory;
        } else {
          // If category not valid, use first category as fallback
          result[skill] = validCategories[0];
          console.warn(`Invalid category "${classification}" for skill "${skill}", defaulting to "${validCategories[0]}"`);
        }
      }

      return result;
    } catch (parseError) {
      console.error('Failed to parse AI response:', content, parseError);
      throw new Error('Failed to parse AI classification response. Please try again.');
    }
  }

  private handleApiError(error: any): Error {
    if (error instanceof Error) {
      // Handle specific error types
      if (error.message.includes('401')) {
        return new Error('Invalid API key. Please check your OpenRouter API key in settings.');
      }
      if (error.message.includes('429')) {
        return new Error('Rate limit exceeded. Please try again in a few minutes.');
      }
      if (error.message.includes('500')) {
        return new Error('OpenRouter service is temporarily unavailable. Please try again later.');
      }
      return error;
    }
    return new Error('An unexpected error occurred while classifying skills.');
  }

  async testApiKey(apiKey: string): Promise<boolean> {
    try {
      const testRequest: ClassificationRequest = {
        skills: ['JavaScript'],
        categories: ['Programming Languages', 'Other']
      };
      
      await this.classifySkills(testRequest, apiKey);
      return true;
    } catch (error) {
      console.error('API key test failed:', error);
      return false;
    }
  }

  getUsageEstimate(skillCount: number): { estimatedTokens: number; estimatedCost: string } {
    // Rough estimate: ~50 tokens per skill + base prompt overhead
    const estimatedTokens = Math.ceil(skillCount * 50 + 200);
    // Estimate cost based on GPT-3.5-turbo pricing (~$0.002 per 1K tokens)
    const estimatedCost = ((estimatedTokens / 1000) * 0.002).toFixed(4);
    
    return {
      estimatedTokens,
      estimatedCost: `$${estimatedCost}`
    };
  }
}