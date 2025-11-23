import React from 'react';

// Single source of truth for the Auth context to avoid circular imports.
const AuthContext = React.createContext(null);

export default AuthContext;
