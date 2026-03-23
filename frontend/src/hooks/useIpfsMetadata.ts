import { useState, useEffect } from 'react';

export interface IpfsMetadata {
    name: string;
    description: string;
    image?: string;
    attributes?: { trait_type: string; value: string }[];
}

export function useIpfsMetadata(uri: string) {
    const [metadata, setMetadata] = useState<IpfsMetadata | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<Error | null>(null);

    useEffect(() => {
        let isMounted = true;
        
        async function fetchMetadata() {
            if (!uri) {
                setLoading(false);
                return;
            }

            try {
                // Handle ipfs:// protocol or raw CID
                let fetchUrl = uri;
                if (uri.startsWith('ipfs://')) {
                    fetchUrl = `https://ipfs.io/ipfs/${uri.replace('ipfs://', '')}`;
                } else if (!uri.startsWith('http')) {
                    fetchUrl = `https://ipfs.io/ipfs/${uri}`;
                }

                const res = await fetch(fetchUrl);
                if (!res.ok) throw new Error('Failed to fetch metadata');
                
                const data = await res.json();
                if (isMounted) setMetadata(data);
            } catch (err: any) {
                if (isMounted) setError(err);
            } finally {
                if (isMounted) setLoading(false);
            }
        }

        fetchMetadata();
        return () => { isMounted = false; };
    }, [uri]);

    return { metadata, loading, error };
}
