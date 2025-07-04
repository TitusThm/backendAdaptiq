import User from '../models/User.js';
import TrainingPlan from '../models/TrainingPlan.js';

/**
 * Middleware to verify that the authenticated user has an active premium subscription
 * This provides true backend security that cannot be bypassed by frontend manipulation
 * 
 * Usage: Add after verifyToken middleware in routes that require premium access
 * Example: router.post('/premium-feature', verifyToken, verifyPremium, controller);
 */
export const verifyPremium = async (req, res, next) => {
  try {
    console.log('=== Premium Verification Started ===');
    console.log('User ID from token:', req.user.sub);

    // Get user with subscription data
    const user = await User.findById(req.user.sub).populate('subscription');
    
    if (!user) {
      console.log('Premium verification failed: User not found');
      return res.status(404).json({
        message: "User not found",
        code: "USER_NOT_FOUND"
      });
    }

    console.log('User found:', {
      id: user._id,
      email: user.email,
      hasSubscription: !!user.subscription,
      subscriptionType: user.subscription?.type
    });

    // Check if user has a subscription
    if (!user.subscription) {
      console.log('Premium verification failed: No subscription found');
      return res.status(403).json({
        message: "Premium subscription required to access this feature",
        code: "PREMIUM_REQUIRED",
        userMessage: "This feature is available for Premium users only. Upgrade to access advanced features!"
      });
    }

    // Check if subscription is active (this method handles expiration automatically)
    const isActive = await user.subscription.isActive();
    
    console.log('Subscription status:', {
      type: user.subscription.type,
      isActive: isActive,
      startDate: user.subscription.startDate,
      endDate: user.subscription.endDate
    });

    if (user.subscription.type !== 'PREMIUM' || !isActive) {
      console.log('Premium verification failed: Subscription not active or not premium');
      return res.status(403).json({
        message: "Active premium subscription required to access this feature",
        code: "PREMIUM_REQUIRED",
        userMessage: user.subscription.type === 'FREE' 
          ? "This feature is available for Premium users only. Upgrade to unlock!"
          : "Your premium subscription has expired. Please renew to continue accessing premium features."
      });
    }

    console.log('=== Premium Verification Success ===');
    // User has valid premium subscription, proceed to the protected route
    next();
  } catch (error) {
    console.error('=== Premium Verification Error ===');
    console.error('Error details:', error);
    return res.status(500).json({
      message: "Failed to verify premium status",
      code: "PREMIUM_CHECK_ERROR",
      userMessage: "Unable to verify subscription status. Please try again."
    });
  }
};

/**
 * Optional: Middleware for features that have different behavior for free vs premium users
 * This doesn't block access but adds premium status to the request
 */
export const checkPremiumStatus = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.sub).populate('subscription');
    
    if (user?.subscription) {
      const isActive = await user.subscription.isActive();
      req.isPremium = user.subscription.type === 'PREMIUM' && isActive;
    } else {
      req.isPremium = false;
    }
    
    console.log(`Premium status check: User ${req.user.sub} is ${req.isPremium ? 'PREMIUM' : 'FREE'}`);
    next();
  } catch (error) {
    console.error('Error checking premium status:', error);
    req.isPremium = false; // Default to free on error
    next();
  }
};

/**
 * Middleware specifically for questionnaire updates
 * Allows premium users always, free users only if they don't have active training plans
 */
export const verifyQuestionnaireUpdate = async (req, res, next) => {
  try {
    console.log('=== Questionnaire Update Verification Started ===');
    console.log('User ID from token:', req.user.sub);

    // Get user with subscription data
    const user = await User.findById(req.user.sub).populate('subscription');
    
    if (!user) {
      console.log('Questionnaire verification failed: User not found');
      return res.status(404).json({
        message: "User not found",
        code: "USER_NOT_FOUND"
      });
    }

    // Check if user has premium subscription
    let isPremium = false;
    if (user.subscription) {
      const isActive = await user.subscription.isActive();
      isPremium = user.subscription.type === 'PREMIUM' && isActive;
    }

    console.log('User subscription status:', {
      id: user._id,
      email: user.email,
      hasSubscription: !!user.subscription,
      subscriptionType: user.subscription?.type,
      isPremium: isPremium
    });

    // Premium users can always update questionnaire
    if (isPremium) {
      console.log('=== Premium User - Questionnaire Update Allowed ===');
      return next();
    }

    // For free users, check if they have active training plans
    const plans = await TrainingPlan.find({ user: req.user.sub }).populate('trainingSessions');
    
    // Check if any training plan is still active (plan ends on the day of the last session)
    const now = new Date();
    now.setHours(23, 59, 59, 999); // Set to end of today for comparison
    
    let latestPlanEndDate = null;
    const hasActivePlans = plans.some(plan => {
      if (!plan.trainingSessions || plan.trainingSessions.length === 0) {
        return false;
      }
      
      // Find the latest session date (plan end date)
      const planEndDate = new Date(Math.max(...plan.trainingSessions.map(session => 
        new Date(session.scheduledDate).getTime()
      )));
      
      // Track the latest plan end date for error message
      if (!latestPlanEndDate || planEndDate > latestPlanEndDate) {
        latestPlanEndDate = planEndDate;
      }
      
      // Plan is active if the last session is today or in the future
      return planEndDate >= now;
    });

    console.log('Training plan status:', {
      totalPlans: plans.length,
      hasActivePlans: hasActivePlans,
      latestPlanEndDate: latestPlanEndDate?.toISOString().split('T')[0]
    });

    if (hasActivePlans) {
      console.log('Questionnaire verification failed: Free user with active training plans');
      return res.status(403).json({
        message: "Premium subscription required to update questionnaire during active training plan",
        code: "PREMIUM_REQUIRED",
        userMessage: "You currently have an active training plan. Premium users can update their questionnaire answers anytime during their training plan, while free users need to wait until their current plan is completed.",
        planEndDate: latestPlanEndDate?.toISOString().split('T')[0] // Include plan end date for frontend
      });
    }

    console.log('=== Free User with No Active Plans - Questionnaire Update Allowed ===');
    // Free user with no active training plans can update
    next();
  } catch (error) {
    console.error('=== Questionnaire Verification Error ===');
    console.error('Error details:', error);
    return res.status(500).json({
      message: "Failed to verify questionnaire update permissions",
      code: "QUESTIONNAIRE_CHECK_ERROR",
      userMessage: "Unable to verify permissions. Please try again."
    });
  }
}; 