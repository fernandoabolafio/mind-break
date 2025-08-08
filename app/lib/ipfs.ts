import { v4 as uuidv4 } from 'uuid';

// Types for our shared universe
export type SharedThought = {
  id: string;
  text: string;
  authorId: string; // Anonymous identifier
  timestamp: number;
  position: {
    x: number;
    y: number;
    rotation: number;
    scale: number;
    opacity: number;
  };
};

export type UniverseData = {
  version: string;
  thoughts: SharedThought[];
  lastUpdated: number;
};

// We'll use a public IPFS gateway for now
const IPFS_GATEWAY = "https://ipfs.io/ipfs/";
const IPFS_UPLOAD_URL = "https://api.web3.storage/upload";

// For demo purposes, we'll use a mock service that simulates IPFS
// In production, you'd want to use a proper IPFS service with authentication
export class IPFSService {
  private authorId: string;

  constructor() {
    // Get or create a persistent anonymous author ID
    const stored = typeof window !== 'undefined' ? localStorage.getItem('mind-break-author-id') : null;
    if (stored) {
      this.authorId = stored;
    } else {
      this.authorId = uuidv4();
      if (typeof window !== 'undefined') {
        localStorage.setItem('mind-break-author-id', this.authorId);
      }
    }
  }

  // Since we need API keys for most IPFS services, let's create a simple
  // shared backend using a public JSON storage service for the demo
  async uploadThought(thought: {
    text: string;
    x: number;
    y: number;
    rotation: number;
    scale: number;
    opacity: number;
  }): Promise<SharedThought> {
    const sharedThought: SharedThought = {
      id: uuidv4(),
      text: thought.text,
      authorId: this.authorId,
      timestamp: Date.now(),
      position: {
        x: thought.x,
        y: thought.y,
        rotation: thought.rotation,
        scale: thought.scale,
        opacity: thought.opacity,
      },
    };

    // For now, we'll store in a local array that simulates shared storage
    // In a real implementation, this would upload to IPFS
    await this.addToSharedUniverse(sharedThought);
    
    return sharedThought;
  }

  async getSharedUniverse(): Promise<SharedThought[]> {
    try {
      // For demo, we'll use localStorage to simulate a shared universe
      // In production, this would fetch from IPFS
      const stored = localStorage.getItem('mind-break-shared-universe');
      if (stored) {
        const data = JSON.parse(stored);
        return data.thoughts || [];
      }
      return [];
    } catch (error) {
      console.error('Failed to fetch shared universe:', error);
      return [];
    }
  }

  private async addToSharedUniverse(thought: SharedThought): Promise<void> {
    try {
      const current = await this.getSharedUniverse();
      const updated = [...current, thought];
      
      // Keep only the last 100 thoughts to prevent infinite growth
      const trimmed = updated.slice(-100);
      
      const universeData: UniverseData = {
        version: '1.0',
        thoughts: trimmed,
        lastUpdated: Date.now(),
      };
      
      // For demo, store locally
      localStorage.setItem('mind-break-shared-universe', JSON.stringify(universeData));
    } catch (error) {
      console.error('Failed to update shared universe:', error);
    }
  }

  getAuthorId(): string {
    return this.authorId;
  }
}

// Singleton instance
export const ipfsService = new IPFSService();
