const { admin } = require('../config/firebase-admin');

const authenticateUser = async (req, res, next) => {
  try {
    // Get the authorization header
    const authHeader = req.headers.authorization;
    
    if (!authHeader) {
      return res.status(401).json({ 
        error: 'No authorization header provided',
        code: 'AUTH_MISSING_HEADER'
      });
    }

    // Check if it starts with 'Bearer '
    if (!authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ 
        error: 'Invalid authorization header format. Expected: Bearer <token>',
        code: 'AUTH_INVALID_FORMAT'
      });
    }

    // Extract the token
    const token = authHeader.substring(7); // Remove 'Bearer ' prefix

    if (!token) {
      return res.status(401).json({ 
        error: 'No token provided',
        code: 'AUTH_MISSING_TOKEN'
      });
    }

    // Verify the Firebase token
    const decodedToken = await admin.auth().verifyIdToken(token);
    
    // Add user info to request object
    req.user = {
      uid: decodedToken.uid,
      email: decodedToken.email,
      name: decodedToken.name,
      picture: decodedToken.picture,
      emailVerified: decodedToken.email_verified
    };

    console.log('Authenticated user:', req.user.email);
    next();
  } catch (error) {
    console.error('Authentication error:', error.message);
    
    let errorMessage = 'Invalid authentication token';
    let errorCode = 'AUTH_INVALID_TOKEN';
    
    if (error.code === 'auth/id-token-expired') {
      errorMessage = 'Authentication token has expired';
      errorCode = 'AUTH_TOKEN_EXPIRED';
    } else if (error.code === 'auth/id-token-revoked') {
      errorMessage = 'Authentication token has been revoked';
      errorCode = 'AUTH_TOKEN_REVOKED';
    }

    return res.status(401).json({ 
      error: errorMessage,
      code: errorCode
    });
  }
};

module.exports = { authenticateUser };