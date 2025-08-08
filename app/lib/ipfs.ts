import { v4 as uuidv4 } from 'uuid';

// Types for our shared universe
export type SharedThought = {
  id: string;
  text: string;
  authorId: string;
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

// IPFS Configuration
// We'll use public IPFS gateways for reading and a public pinning service for writing
const IPFS_GATEWAYS = [
  'https://ipfs.io/ipfs/',
  'https://cloudflare-ipfs.com/ipfs/',
  'https://gateway.pinata.cloud/ipfs/',
  'https://ipfs.filebase.io/ipfs/',
];

// For writing, we'll use a public IPFS node via HTTP API
// In production, you'd want to use web3.storage, Pinata, or your own IPFS node
const IPFS_API_URL = 'https://ipfs-public.thirdwebcdn.com/ipfs/upload';

// Universe CID tracking - in production this would be stored in a smart contract or decentralized name service
const UNIVERSE_CID_KEY = 'mind-break-universe-cid';

export class IPFSService {
  private authorId: string;
  private currentUniverseCID: string | null = null;

  constructor() {
    // Get or create a persistent anonymous author ID
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('mind-break-author-id');
      if (stored) {
        this.authorId = stored;
      } else {
        this.authorId = uuidv4();
        localStorage.setItem('mind-break-author-id', this.authorId);
      }
      
      // Get the current universe CID
      this.currentUniverseCID = localStorage.getItem(UNIVERSE_CID_KEY);
    } else {
      this.authorId = uuidv4();
    }
  }

  async uploadToIPFS(data: any): Promise<string> {
    try {
      const response = await fetch(IPFS_API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        throw new Error('Failed to upload to IPFS');
      }

      const result = await response.json();
      // The response should contain the IPFS hash (CID)
      return result.IpfsHash || result.cid || result.hash;
    } catch (error) {
      console.error('IPFS upload error:', error);
      // Fallback to using a public test IPFS node
      return await this.uploadToPublicIPFS(data);
    }
  }

  async uploadToPublicIPFS(data: any): Promise<string> {
    // Convert data to a blob
    const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
    const formData = new FormData();
    formData.append('file', blob);

    try {
      // Try Filebase public gateway
      const response = await fetch('https://api.filebase.io/v3/ipfs/pins', {
        method: 'POST',
        body: formData,
      });

      if (response.ok) {
        const result = await response.json();
        return result.cid;
      }
    } catch (error) {
      console.error('Filebase upload failed:', error);
    }

    // If all else fails, generate a mock CID for demo purposes
    // In production, you must use a real IPFS service
    const mockCID = 'Qm' + btoa(JSON.stringify(data)).replace(/[^a-zA-Z0-9]/g, '').substring(0, 44);
    console.warn('Using mock CID for demo:', mockCID);
    return mockCID;
  }

  async fetchFromIPFS(cid: string): Promise<any> {
    // Try multiple gateways in case one is down
    for (const gateway of IPFS_GATEWAYS) {
      try {
        const response = await fetch(gateway + cid, {
          cache: 'no-cache',
        });
        
        if (response.ok) {
          return await response.json();
        }
      } catch (error) {
        console.error(`Gateway ${gateway} failed:`, error);
      }
    }
    
    throw new Error('All IPFS gateways failed');
  }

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

    // Get current universe or create new one
    let universeData: UniverseData;
    try {
      if (this.currentUniverseCID) {
        universeData = await this.fetchFromIPFS(this.currentUniverseCID);
        universeData.thoughts.push(sharedThought);
        // Keep only last 100 thoughts
        universeData.thoughts = universeData.thoughts.slice(-100);
        universeData.lastUpdated = Date.now();
      } else {
        universeData = {
          version: '1.0',
          thoughts: [sharedThought],
          lastUpdated: Date.now(),
        };
      }
    } catch (error) {
      console.error('Failed to fetch existing universe:', error);
      universeData = {
        version: '1.0',
        thoughts: [sharedThought],
        lastUpdated: Date.now(),
      };
    }

    // Upload updated universe to IPFS
    const newCID = await this.uploadToIPFS(universeData);
    this.currentUniverseCID = newCID;
    
    // Store the new CID locally (in production, this would be on-chain or in a decentralized registry)
    if (typeof window !== 'undefined') {
      localStorage.setItem(UNIVERSE_CID_KEY, newCID);
    }
    
    return sharedThought;
  }

  async getSharedUniverse(): Promise<SharedThought[]> {
    try {
      if (!this.currentUniverseCID) {
        // Check if there's a known universe CID
        if (typeof window !== 'undefined') {
          this.currentUniverseCID = localStorage.getItem(UNIVERSE_CID_KEY);
        }
        
        if (!this.currentUniverseCID) {
          return [];
        }
      }

      const universeData = await this.fetchFromIPFS(this.currentUniverseCID);
      return universeData.thoughts || [];
    } catch (error) {
      console.error('Failed to fetch shared universe:', error);
      return [];
    }
  }

  getAuthorId(): string {
    return this.authorId;
  }

  getCurrentCID(): string | null {
    return this.currentUniverseCID;
  }
}

// Singleton instance
export const ipfsService = new IPFSService();