import React from 'react';

const Footer: React.FC = () => (
  <footer className="border-t border-white/10 bg-[#0B1520] text-xs text-gray-400 py-3 px-4 flex justify-between">
    <span>© {new Date().getFullYear()} NEPSE Smart Advisor</span>
    <span>Educational use only — not investment advice.</span>
  </footer>
);

export default Footer;
