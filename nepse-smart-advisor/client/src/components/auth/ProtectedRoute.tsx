import React from 'react';

interface Props {
  children: React.ReactElement;
}

const ProtectedRoute: React.FC<Props> = ({ children }) => {
  // In demo mode, all routes are accessible without authentication
  return children;
};

export default ProtectedRoute;
