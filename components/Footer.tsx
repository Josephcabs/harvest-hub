import Link from 'next/link';

export default function Footer() {
  return (
    <footer className="border-t border-[#e8dcc8] bg-[#f5f1ed] mt-auto">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          <div className="col-span-1 md:col-span-2">
            <h3 className="text-lg font-bold text-[#2d5016] mb-3">Harvest Hub</h3>
            <p className="text-sm text-[#1a2e1a]/70 max-w-md">
              Creating hyper-local, self-sustaining circular food economies that ensure every resident has access to quality food, leveraging technology for transparency and dignity.
            </p>
          </div>
          
          <div>
            <h4 className="text-sm font-semibold text-[#2d5016] mb-3">Navigation</h4>
            <ul className="space-y-2 text-sm text-[#1a2e1a]/70">
              <li>
                <Link href="/" className="hover:text-[#4a7c2e] transition-colors">
                  Home
                </Link>
              </li>
              <li>
                <Link href="/listings" className="hover:text-[#4a7c2e] transition-colors">
                  Browse Listings
                </Link>
              </li>
              <li>
                <Link href="/#how-it-works" className="hover:text-[#4a7c2e] transition-colors">
                  How It Works
                </Link>
              </li>
            </ul>
          </div>
          
          <div>
            <h4 className="text-sm font-semibold text-[#2d5016] mb-3">Connect</h4>
            <ul className="space-y-2 text-sm text-[#1a2e1a]/70">
              <li>
                <Link href="/auth" className="hover:text-[#4a7c2e] transition-colors">
                  Sign In
                </Link>
              </li>
              <li>
                <Link href="/auth" className="hover:text-[#4a7c2e] transition-colors">
                  Create Account
                </Link>
              </li>
            </ul>
          </div>
        </div>
        
        <div className="mt-8 pt-8 border-t border-[#e8dcc8]">
          <p className="text-xs text-center text-[#1a2e1a]/60">
            © {new Date().getFullYear()} Harvest Hub. Built with care for our communities.
          </p>
        </div>
      </div>
    </footer>
  );
}
