const axios = require('axios');
require('dotenv').config();

const HF_API_KEY = process.env.HUGGING_FACE_API_KEY;

// We will use a standard Vision Transformer model for feature extraction.
const MODEL_URL = "https://api-inference.huggingface.co/models/google/vit-base-patch16-224-in21k";

async function getFaceEmbedding(imageBuffer) {
    try {
        const response = await axios.post(
            MODEL_URL,
            imageBuffer,
            {
                headers: {
                    Authorization: `Bearer ${HF_API_KEY}`,
                    "Content-Type": "application/octet-stream"
                }
            }
        );
        // The API returns a 1D or 2D array representing the embedding.
        // For CLIP it usually returns an array of shape [1, 512] or [512].
        let embedding = response.data;
        if (Array.isArray(embedding) && Array.isArray(embedding[0])) {
            embedding = embedding[0];
        }
        return embedding;
    } catch (error) {
        console.error("Error calling Hugging Face API:", error.response ? error.response.data : error.message);
        throw new Error("Failed to generate face embedding.");
    }
}

function cosineSimilarity(vecA, vecB) {
    let dotProduct = 0;
    let normA = 0;
    let normB = 0;
    for (let i = 0; i < vecA.length; i++) {
        dotProduct += vecA[i] * vecB[i];
        normA += vecA[i] * vecA[i];
        normB += vecB[i] * vecB[i];
    }
    if (normA === 0 || normB === 0) return 0;
    return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
}

module.exports = { getFaceEmbedding, cosineSimilarity };
