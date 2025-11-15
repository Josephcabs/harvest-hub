"use client";

import Link from "next/link";
import { motion } from "framer-motion";

function Header() {
  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-white/80 backdrop-blur-md border-b border-gray-100">
      <nav className="max-w-7xl mx-auto px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <Link href="/" className="text-xl font-semibold text-[#1a3a2e] tracking-tight">
            Harvest Hub
          </Link>
          <div className="flex items-center gap-8">
            <Link
              href="/listings"
              className="text-sm font-medium text-gray-600 hover:text-[#1a3a2e] transition-colors"
            >
              Listings
            </Link>
            <Link
              href="#how-it-works"
              className="text-sm font-medium text-gray-600 hover:text-[#1a3a2e] transition-colors hidden sm:block"
            >
              How it works
            </Link>
            <Link
              href="/auth"
              className="text-sm font-medium text-gray-600 hover:text-[#1a3a2e] transition-colors"
            >
              Sign in
            </Link>
            <Link
              href="/auth"
              className="px-4 py-2 bg-[#1a5d3f] text-white text-sm font-medium rounded-lg hover:bg-[#0f3d2a] transition-colors"
            >
              Get started
            </Link>
          </div>
        </div>
      </nav>
    </header>
  );
}

function Footer() {
  return (
    <footer className="bg-[#1a3a2e] text-white">
      <div className="max-w-7xl mx-auto px-6 lg:px-8 py-16">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-12">
          <div className="col-span-2 md:col-span-2">
            <h3 className="text-xl font-semibold mb-4">Harvest Hub</h3>
            <p className="text-gray-300 text-sm max-w-md leading-relaxed">
              Creating hyper-local, self-sustaining circular food economies that
              ensure every resident has access to quality food.
            </p>
          </div>
          <div>
            <h4 className="font-semibold mb-4 text-sm">Product</h4>
            <ul className="space-y-3 text-sm text-gray-300">
              <li>
                <Link href="/listings" className="hover:text-white transition-colors">
                  Browse Listings
                </Link>
              </li>
              <li>
                <Link href="#how-it-works" className="hover:text-white transition-colors">
                  How it Works
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <h4 className="font-semibold mb-4 text-sm">Company</h4>
            <ul className="space-y-3 text-sm text-gray-300">
              <li>
                <Link href="/auth" className="hover:text-white transition-colors">
                  Sign In
                </Link>
              </li>
              <li>
                <Link href="/auth" className="hover:text-white transition-colors">
                  Get Started
                </Link>
              </li>
            </ul>
          </div>
        </div>
        <div className="border-t border-gray-700 mt-12 pt-8 text-center text-gray-400 text-sm">
          <p>&copy; 2025 Harvest Hub. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}

function HeroSection() {
  return (
    <section className="relative pt-32 pb-24 px-6 lg:px-8 overflow-hidden bg-gradient-to-b from-white to-gray-50">
      <div className="max-w-7xl mx-auto">
        <div className="max-w-4xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <h1 className="text-5xl sm:text-6xl lg:text-7xl font-bold text-[#1a3a2e] mb-6 leading-tight tracking-tight">
              Connect surplus food
              <br />
              <span className="text-[#1a5d3f]">with neighbors who need it</span>
            </h1>
          </motion.div>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
          >
            <p className="text-xl sm:text-2xl text-gray-600 mb-10 max-w-2xl mx-auto leading-relaxed">
              Globally, one third of all food produced is wasted, while millions
              remain food insecure. We're solving a coordination and
              accessibility problem, not a supply problem.
            </p>
          </motion.div>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="flex flex-col sm:flex-row gap-4 justify-center items-center"
          >
            <Link
              href="/auth"
              className="px-8 py-4 bg-[#1a5d3f] text-white rounded-lg font-semibold text-base hover:bg-[#0f3d2a] transition-all shadow-lg hover:shadow-xl"
            >
              Get started
            </Link>
            <Link
              href="/listings"
              className="px-8 py-4 bg-white text-[#1a5d3f] rounded-lg font-semibold text-base border-2 border-[#1a5d3f] hover:bg-gray-50 transition-all"
            >
              Browse local listings
            </Link>
          </motion.div>
        </div>
      </div>
      <div className="absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-[#1a5d3f]/5 rounded-full blur-3xl"></div>
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-[#d4a574]/10 rounded-full blur-3xl"></div>
      </div>
    </section>
  );
}

function ProblemSolutionSection() {
  return (
    <section className="py-24 px-6 lg:px-8 bg-white">
      <div className="max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
          >
            <h2 className="text-4xl sm:text-5xl font-bold text-[#1a3a2e] mb-6 leading-tight">
              The problem is coordination, not supply
            </h2>
            <div className="space-y-4 text-lg text-gray-600 leading-relaxed">
              <p>
                While one third of all food produced globally goes to waste,
                millions of people face food insecurity every day. The gap isn't
                about availability—it's about connecting surplus food with the
                people who need it, when they need it.
              </p>
              <p>
                Harvest Hub solves this by creating real-time connections between
                residents with surplus food, volunteers who can help distribute,
                and local pantries that serve communities.
              </p>
            </div>
          </motion.div>
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="grid grid-cols-1 gap-6"
          >
            {[
              {
                title: "Residents",
                description: "Share surplus produce or prepared meals with your neighbors",
              },
              {
                title: "Volunteers",
                description: "Help distribute food to neighbors in your community",
              },
              {
                title: "Pantries",
                description: "Connect with local food sources to serve your community",
              },
            ].map((card, idx) => (
              <motion.div
                key={card.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: idx * 0.1 }}
                whileHover={{ y: -2 }}
                className="bg-gray-50 rounded-xl p-6 border border-gray-100 hover:border-gray-200 hover:shadow-md transition-all"
              >
                <h3 className="font-semibold text-xl text-[#1a3a2e] mb-2">
                  {card.title}
                </h3>
                <p className="text-gray-600">{card.description}</p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </div>
    </section>
  );
}

function HowItWorksSection() {
  const steps = [
    {
      number: "01",
      title: "Post surplus food",
      description:
        "Residents post available surplus food—fresh produce from gardens, extra prepared meals, or pantry items—with location and availability details.",
    },
    {
      number: "02",
      title: "Claim safely nearby",
      description:
        "Neighbors, volunteers, and local pantries can browse and claim listings in real-time, with clear location and pickup information.",
    },
    {
      number: "03",
      title: "Support local pantries",
      description:
        "Pantries get direct access to community surplus, reducing waste while ensuring dignified access to quality food for those in need.",
    },
  ];

  return (
    <section
      id="how-it-works"
      className="py-24 px-6 lg:px-8 bg-gray-50"
    >
      <div className="max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center mb-16"
        >
          <h2 className="text-4xl sm:text-5xl font-bold text-[#1a3a2e] mb-4">
            How it works
          </h2>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Three simple steps to create a circular food economy in your
            neighborhood
          </p>
        </motion.div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {steps.map((step, idx) => (
            <motion.div
              key={step.number}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: idx * 0.15 }}
              className="bg-white rounded-2xl p-8 border border-gray-100 hover:shadow-lg transition-all"
            >
              <div className="text-5xl font-bold text-[#1a5d3f]/20 mb-6">
                {step.number}
              </div>
              <h3 className="text-2xl font-semibold text-[#1a3a2e] mb-4">
                {step.title}
              </h3>
              <p className="text-gray-600 leading-relaxed">{step.description}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

function ImpactSection() {
  const stats = [
    { value: "2,450", label: "Food items saved" },
    { value: "8,200", label: "Meals shared" },
    { value: "127", label: "Neighborhoods connected" },
  ];

  return (
    <section className="py-24 px-6 lg:px-8 bg-white">
      <div className="max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center mb-16"
        >
          <h2 className="text-4xl sm:text-5xl font-bold text-[#1a3a2e] mb-6">
            Building hyper-local, self-sustaining food economies
          </h2>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto leading-relaxed">
            Our vision is to create circular food economies that ensure every
            resident has access to quality food, leveraging technology for
            transparency and dignity. Every connection made reduces waste and
            strengthens community bonds.
          </p>
        </motion.div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-12 max-w-4xl mx-auto">
          {stats.map((stat, idx) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, scale: 0.9 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: idx * 0.1 }}
              className="text-center"
            >
              <div className="text-5xl sm:text-6xl font-bold text-[#1a5d3f] mb-3">
                {stat.value}
              </div>
              <div className="text-gray-600 font-medium text-lg">{stat.label}</div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

function CTAFooterSection() {
  return (
    <section className="py-24 px-6 lg:px-8 bg-gradient-to-br from-[#1a5d3f] to-[#0f3d2a] text-white">
      <div className="max-w-4xl mx-auto text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
        >
          <h2 className="text-4xl sm:text-5xl font-bold mb-6">
            Start your local food hub today
          </h2>
          <p className="text-xl text-gray-200 mb-10 max-w-2xl mx-auto leading-relaxed">
            Join a community that values dignity, transparency, and mutual aid.
            Every listing you post or claim strengthens the circular economy in
            your neighborhood.
          </p>
          <Link
            href="/auth"
            className="inline-block px-8 py-4 bg-white text-[#1a5d3f] rounded-lg font-semibold text-base hover:bg-gray-50 transition-all shadow-lg hover:shadow-xl"
          >
            Get started
          </Link>
        </motion.div>
      </div>
    </section>
  );
}

export default function Home() {
  return (
    <div className="min-h-screen bg-white">
      <Header />
      <main>
        <HeroSection />
        <ProblemSolutionSection />
        <HowItWorksSection />
        <ImpactSection />
        <CTAFooterSection />
      </main>
      <Footer />
    </div>
  );
}
