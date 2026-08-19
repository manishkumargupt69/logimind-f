export type Sentiment = 'positive' | 'negative';

export interface WordItem {
    word: string;
    sentiment: Sentiment;
    frequency: number;
}

export interface CallAnalyticsSummary {
    totalWords: number;
    positiveWords: number;
    negativeWords: number;
    totalFrequency: number;
    positiveFrequency: number;
    negativeFrequency: number;
}

export interface CallAnalyticsResponse {
    summary: CallAnalyticsSummary;
    words: WordItem[];
}

export const MOCK_CALL_ANALYTICS_RESPONSE: CallAnalyticsResponse = {
    summary: {
        totalWords: 40,
        positiveWords: 20,
        negativeWords: 20,
        totalFrequency: 612,
        positiveFrequency: 331,
        negativeFrequency: 281
    },
    words: [
        { word: 'happy', sentiment: 'positive', frequency: 24 },
        { word: 'great', sentiment: 'positive', frequency: 21 },
        { word: 'excellent', sentiment: 'positive', frequency: 19 },
        { word: 'amazing', sentiment: 'positive', frequency: 18 },
        { word: 'love', sentiment: 'positive', frequency: 22 },
        { word: 'good', sentiment: 'positive', frequency: 20 },
        { word: 'wonderful', sentiment: 'positive', frequency: 15 },
        { word: 'fantastic', sentiment: 'positive', frequency: 14 },
        { word: 'awesome', sentiment: 'positive', frequency: 17 },
        { word: 'perfect', sentiment: 'positive', frequency: 13 },
        { word: 'best', sentiment: 'positive', frequency: 19 },
        { word: 'beautiful', sentiment: 'positive', frequency: 12 },
        { word: 'brilliant', sentiment: 'positive', frequency: 11 },
        { word: 'positive', sentiment: 'positive', frequency: 10 },
        { word: 'delightful', sentiment: 'positive', frequency: 9 },
        { word: 'impressive', sentiment: 'positive', frequency: 13 },
        { word: 'enjoy', sentiment: 'positive', frequency: 16 },
        { word: 'satisfied', sentiment: 'positive', frequency: 12 },
        { word: 'grateful', sentiment: 'positive', frequency: 8 },
        { word: 'success', sentiment: 'positive', frequency: 17 },
        { word: 'bad', sentiment: 'negative', frequency: 20 },
        { word: 'terrible', sentiment: 'negative', frequency: 18 },
        { word: 'awful', sentiment: 'negative', frequency: 16 },
        { word: 'horrible', sentiment: 'negative', frequency: 15 },
        { word: 'hate', sentiment: 'negative', frequency: 19 },
        { word: 'poor', sentiment: 'negative', frequency: 17 },
        { word: 'worst', sentiment: 'negative', frequency: 21 },
        { word: 'disappointing', sentiment: 'negative', frequency: 14 },
        { word: 'sad', sentiment: 'negative', frequency: 13 },
        { word: 'angry', sentiment: 'negative', frequency: 12 },
        { word: 'annoying', sentiment: 'negative', frequency: 15 },
        { word: 'frustrating', sentiment: 'negative', frequency: 14 },
        { word: 'negative', sentiment: 'negative', frequency: 11 },
        { word: 'broken', sentiment: 'negative', frequency: 10 },
        { word: 'useless', sentiment: 'negative', frequency: 12 },
        { word: 'failure', sentiment: 'negative', frequency: 13 },
        { word: 'disgusting', sentiment: 'negative', frequency: 9 },
        { word: 'unpleasant', sentiment: 'negative', frequency: 8 },
        { word: 'difficult', sentiment: 'negative', frequency: 15 },
        { word: 'problem', sentiment: 'negative', frequency: 19 }
    ]
};