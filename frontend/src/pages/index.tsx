import { useEffect, useState } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { Market } from '@predixt/shared';
import { marketsAPI } from '../services/api';
import { useAuth } from '../hooks/useAuth';

export default function Home() {
  const [markets, setMarkets] = useState<Market[]>([]);
  const [loading, setLoading] = useState(true);
  const { isAuthenticated, user } = useAuth();

  useEffect(() => {
    loadMarkets();
  }, []);

  const loadMarkets = async () => {
    try {
      const response = await marketsAPI.getAll('OPEN');
      setMarkets(response.data);
    } catch (error) {
      console.error('Error loading markets:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Head>
        <title>PREDIXT - Sports Prediction Markets</title>
        <meta name="description" content="Trade sports predictions with dynamic odds" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href="/favicon.ico" />
      </Head>

      <main className="min-h-screen bg-gray-900 text-white">
        {/* Header */}
        <header className="bg-gray-800 border-b border-gray-700">
          <div className="container mx-auto px-4 py-4">
            <div className="flex justify-between items-center">
              <h1 className="text-2xl font-bold text-primary-500">PREDIXT</h1>
              
              <nav className="flex gap-4 items-center">
                <Link href="/markets" className="hover:text-primary-500">
                  Markets
                </Link>
                {isAuthenticated ? (
                  <>
                    <Link href="/portfolio" className="hover:text-primary-500">
                      Portfolio
                    </Link>
                    <span className="text-gray-400">{user?.username}</span>
                  </>
                ) : (
                  <>
                    <Link href="/login" className="hover:text-primary-500">
                      Login
                    </Link>
                    <Link
                      href="/register"
                      className="bg-primary-600 hover:bg-primary-700 px-4 py-2 rounded"
                    >
                      Sign Up
                    </Link>
                  </>
                )}
              </nav>
            </div>
          </div>
        </header>

        {/* Hero Section */}
        <section className="container mx-auto px-4 py-16">
          <div className="text-center max-w-4xl mx-auto">
            <h2 className="text-5xl font-bold mb-6">
              The Smarter Way to Predict Sports
            </h2>
            <p className="text-xl text-gray-300 mb-8">
              Trade outcome shares with dynamic pricing. No house edge. Complete transparency.
            </p>
            {!isAuthenticated && (
              <Link
                href="/register"
                className="inline-block bg-primary-600 hover:bg-primary-700 px-8 py-3 rounded-lg text-lg font-semibold"
              >
                Get Started
              </Link>
            )}
          </div>
        </section>

        {/* Active Markets */}
        <section className="container mx-auto px-4 py-8">
          <h3 className="text-2xl font-bold mb-6">Active Markets</h3>
          
          {loading ? (
            <div className="text-center py-12">
              <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500"></div>
            </div>
          ) : markets.length === 0 ? (
            <div className="text-center py-12 text-gray-400">
              No active markets at the moment
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {markets.map((market) => (
                <Link
                  key={market.id}
                  href={`/markets/${market.id}`}
                  className="block bg-gray-800 rounded-lg p-6 hover:bg-gray-750 transition"
                >
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <span className="text-xs text-primary-500 font-semibold">
                        {market.sport}
                      </span>
                      <h4 className="text-lg font-semibold mt-1">{market.title}</h4>
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    {market.outcomes?.slice(0, 2).map((outcome) => (
                      <div
                        key={outcome.id}
                        className="flex justify-between items-center"
                      >
                        <span className="text-sm text-gray-300">{outcome.name}</span>
                        <span className="text-sm font-semibold text-primary-400">
                          {(outcome.currentPrice * 100).toFixed(1)}%
                        </span>
                      </div>
                    ))}
                  </div>
                  
                  <div className="mt-4 pt-4 border-t border-gray-700">
                    <span className="text-xs text-gray-400">
                      {new Date(market.eventDate).toLocaleDateString()}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* Features */}
        <section className="container mx-auto px-4 py-16">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="text-center">
              <div className="text-4xl mb-4">📊</div>
              <h4 className="text-xl font-semibold mb-2">Dynamic Pricing</h4>
              <p className="text-gray-400">
                Prices reflect real-time market sentiment, not bookmaker margins
              </p>
            </div>
            
            <div className="text-center">
              <div className="text-4xl mb-4">🔒</div>
              <h4 className="text-xl font-semibold mb-2">Zero House Edge</h4>
              <p className="text-gray-400">
                Trade directly with other users. We only charge small transaction fees
              </p>
            </div>
            
            <div className="text-center">
              <div className="text-4xl mb-4">✨</div>
              <h4 className="text-xl font-semibold mb-2">Complete Transparency</h4>
              <p className="text-gray-400">
                All trades and positions visible. No hidden algorithms or restrictions
              </p>
            </div>
          </div>
        </section>

        {/* Footer */}
        <footer className="bg-gray-800 border-t border-gray-700 mt-16">
          <div className="container mx-auto px-4 py-8">
            <div className="text-center text-gray-400">
              <p>&copy; 2025 PREDIXT. All rights reserved.</p>
              <p className="text-sm mt-2">
                Sports prediction market platform MVP
              </p>
            </div>
          </div>
        </footer>
      </main>
    </>
  );
}

