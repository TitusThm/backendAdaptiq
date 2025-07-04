# Premium Features Implementation Guide

This document explains how to implement new premium features using the established premium verification system.

## 🏗️ Architecture Overview

The premium feature system consists of three layers:

1. **Frontend UX** - Provides good user experience and upgrade prompts
2. **Backend Security** - True protection that cannot be bypassed
3. **Database Verification** - Real-time subscription status checking

## 🛡️ Backend Implementation

### 1. Protect Routes with Premium Middleware

For any new premium feature, add the `verifyPremium` middleware to your routes:

```javascript
import { verifyToken } from '../middleware/verifyToken.js';
import { verifyPremium } from '../middleware/verifyPremium.js';

// Full premium protection (blocks non-premium users)
router.post('/premium-feature', verifyToken, verifyPremium, controller);

// Or use checkPremiumStatus for features with different behavior
router.get('/feature-with-limits', verifyToken, checkPremiumStatus, controller);
```

### 2. Using Premium Status in Controllers

```javascript
export const someController = async (req, res) => {
  // With verifyPremium - user is guaranteed to be premium
  console.log('User has premium access');
  
  // With checkPremiumStatus - check req.isPremium
  if (req.isPremium) {
    // Premium behavior
  } else {
    // Free user behavior (with limits)
  }
};
```

### 3. Premium Error Responses

The middleware returns standardized error responses:

```json
{
  "message": "Premium subscription required to access this feature",
  "code": "PREMIUM_REQUIRED",
  "userMessage": "This feature is available for Premium users only. Upgrade to access advanced features!"
}
```

## 🎨 Frontend Implementation

### 1. Add Feature to Premium Configuration

Update `Frontend/src/utils/premiumHelper.js`:

```javascript
export const PREMIUM_FEATURES = {
  AI_CHAT: 'ai_chat',
  ADVANCED_ANALYTICS: 'advanced_analytics',
  YOUR_NEW_FEATURE: 'your_new_feature', // Add here
  // ... existing features
};
```

### 2. Check Premium Status in Components

```javascript
import { isPremiumUser, handlePremiumError, PREMIUM_FEATURES } from '../utils/premiumHelper';

function YourComponent() {
  const [userData, setUserData] = useState(null);
  const [showPremiumModal, setShowPremiumModal] = useState(false);
  
  const isPremium = isPremiumUser(userData);
  
  const handlePremiumFeature = async () => {
    if (!isPremium) {
      setShowPremiumModal(true);
      return;
    }
    
    try {
      // Call your premium API
      await yourPremiumService();
    } catch (error) {
      const errorHandled = handlePremiumError(error, setShowPremiumModal, navigate);
      if (!errorHandled) {
        // Handle other errors
      }
    }
  };
}
```

### 3. Premium UI Patterns

#### Option A: Speech Bubble (Like AI Chat)
```javascript
<div className="relative">
  <Button onClick={handleFeature}>
    Use Feature
  </Button>
  {!isPremium && someCondition && (
    <div className="absolute top-full right-0 mt-2 bg-purple-600 text-white text-xs px-3 py-2 rounded-lg">
      <Crown className="w-3 h-3 inline mr-1" />
      Premium feature - Click to upgrade!
    </div>
  )}
</div>
```

#### Option B: Overlay (For Complex Features)
```javascript
<div className="relative">
  {!isPremium && (
    <div className="absolute inset-0 bg-gradient-to-b from-transparent to-white/90 z-10">
      <div className="bg-white/95 backdrop-blur-sm rounded-lg p-4 text-center">
        <Lock className="w-6 h-6 text-purple-600 mx-auto mb-2" />
        <p>Premium Feature</p>
        <Button onClick={() => navigate('/premium')}>
          <Crown className="w-4 h-4 mr-1" />
          Upgrade Now
        </Button>
      </div>
    </div>
  )}
  {/* Your feature content */}
</div>
```

#### Option C: Replace Content (For Simple Features)
```javascript
{isPremium ? (
  <YourPremiumFeature />
) : (
  <div className="text-center p-6 border-2 border-dashed border-purple-200 rounded-lg">
    <Crown className="w-8 h-8 text-purple-600 mx-auto mb-2" />
    <h3 className="font-semibold mb-2">Premium Feature</h3>
    <p className="text-gray-600 mb-4">Unlock advanced analytics with Premium</p>
    <Button onClick={() => navigate('/premium')}>
      Upgrade to Premium
    </Button>
  </div>
)}
```

## 🔄 Service Layer Implementation

### 1. Create Premium-Protected Service

```javascript
// services/yourPremiumService.js
import axios from 'axios';

export const yourPremiumFeature = async (data, token) => {
  try {
    const response = await axios.post(
      'http://localhost:3000/api/your-premium-endpoint',
      data,
      {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      }
    );
    return response.data;
  } catch (error) {
    // Let the helper handle premium errors
    if (error.response?.status === 403 && error.response?.data?.code === 'PREMIUM_REQUIRED') {
      const premiumError = new Error('PREMIUM_REQUIRED');
      premiumError.userMessage = error.response.data.userMessage;
      throw premiumError;
    }
    
    // Handle other errors...
    throw error;
  }
};
```

## 📋 Implementation Checklist

When adding a new premium feature:

### Backend:
- [ ] Add route with `verifyPremium` middleware
- [ ] Test with free user (should get 403)
- [ ] Test with premium user (should work)
- [ ] Test with expired premium (should get 403)

### Frontend:
- [ ] Add feature to `PREMIUM_FEATURES` constant
- [ ] Use `isPremiumUser()` for premium checks
- [ ] Use `handlePremiumError()` for error handling
- [ ] Add premium upgrade prompt/modal
- [ ] Test all user states (free, premium, expired)

### Testing:
- [ ] Verify frontend restrictions work
- [ ] Verify backend blocks non-premium users
- [ ] Test error handling and user messages
- [ ] Test upgrade flow from feature

## 🔒 Security Best Practices

1. **Never rely on frontend-only checks** - Always use backend verification
2. **Use the middleware consistently** - Don't implement custom premium checks
3. **Handle expired subscriptions** - The `isActive()` method handles this automatically
4. **Provide clear upgrade paths** - Always include upgrade buttons/links
5. **Test with different user states** - Free, premium, expired, no subscription

## 🛠️ Future Enhancements

### Rate Limiting for Free Users
```javascript
// Optional: Allow limited access for free users
export const verifyPremiumOrLimit = async (req, res, next) => {
  const user = await User.findById(req.user.sub).populate('subscription');
  
  if (user.subscription?.type === 'PREMIUM') {
    return next(); // Unlimited access for premium
  }
  
  // Check usage limits for free users
  const dailyUsage = await checkDailyUsage(user._id);
  if (dailyUsage >= FREE_TIER_LIMIT) {
    return res.status(429).json({
      message: "Daily limit reached",
      code: "LIMIT_EXCEEDED",
      userMessage: "You've reached your daily limit. Upgrade to Premium for unlimited access!"
    });
  }
  
  await trackUsage(user._id);
  req.isPremium = false;
  next();
};
```

### Feature Toggles
```javascript
// Add to premiumHelper.js
export const isFeatureEnabled = (feature, user) => {
  const featureFlags = {
    [PREMIUM_FEATURES.NEW_FEATURE]: process.env.ENABLE_NEW_FEATURE === 'true'
  };
  
  return featureFlags[feature] !== false && checkFeatureAccess(feature, user).hasAccess;
};
```

## 📞 Support

If you need help implementing a new premium feature:

1. Check this documentation first
2. Look at the AI Chat implementation as a reference
3. Test thoroughly with different user states
4. Ensure both frontend UX and backend security are implemented

Remember: **Frontend provides UX, Backend provides Security!** 