const bcrypt = require('bcryptjs');
const prisma = require('../config/database');

/**
 * Create a new user (Team or Judge) - Admin only
 */
const createUser = async (req, res) => {
  try {
    const { email, password, role, teamName } = req.body;

    // Validation
    if (!email || !password || !role) {
      return res.status(400).json({ 
        success: false, 
        message: 'Email, password, and role are required.' 
      });
    }

    if (!['TEAM', 'JUDGE'].includes(role)) {
      return res.status(400).json({ 
        success: false, 
        message: 'Role must be either TEAM or JUDGE.' 
      });
    }

    if (role === 'TEAM' && !teamName) {
      return res.status(400).json({ 
        success: false, 
        message: 'Team name is required for team accounts.' 
      });
    }

    // Check if email already exists
    const existingUser = await prisma.user.findUnique({
      where: { email: email.toLowerCase() }
    });

    if (existingUser) {
      return res.status(409).json({ 
        success: false, 
        message: 'Email already exists.' 
      });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user and team (if role is TEAM)
    if (role === 'TEAM') {
      const result = await prisma.$transaction(async (tx) => {
        const user = await tx.user.create({
          data: {
            email: email.toLowerCase(),
            password: hashedPassword,
            role: 'TEAM'
          }
        });

        const team = await tx.team.create({
          data: {
            name: teamName,
            leaderId: user.id
          }
        });

        return { user, team };
      });

      return res.status(201).json({ 
        success: true, 
        message: 'Team account created successfully.',
        data: {
          user: {
            id: result.user.id,
            email: result.user.email,
            role: result.user.role
          },
          team: result.team
        }
      });
    } else {
      // Create Judge user
      const user = await prisma.user.create({
        data: {
          email: email.toLowerCase(),
          password: hashedPassword,
          role: 'JUDGE'
        },
        select: {
          id: true,
          email: true,
          role: true
        }
      });

      return res.status(201).json({ 
        success: true, 
        message: 'Judge account created successfully.',
        data: { user }
      });
    }

  } catch (error) {
    console.error('Create user error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Server error creating user.' 
    });
  }
};

/**
 * Create a new problem statement - Admin only
 */
const createProblemStatement = async (req, res) => {
  try {
    const { title, description, trackType } = req.body;

    if (!title || !description) {
      return res.status(400).json({ 
        success: false, 
        message: 'Title and description are required.' 
      });
    }

    const problemStatement = await prisma.problemStatement.create({
      data: {
        title,
        description,
        trackType: trackType || 'AGENTIC_AI'
      }
    });

    res.status(201).json({ 
      success: true, 
      message: 'Problem statement created successfully.',
      data: { problemStatement }
    });

  } catch (error) {
    console.error('Create problem statement error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Server error creating problem statement.' 
    });
  }
};

/**
 * Get all problem statements - Admin only
 */
const getAllProblemStatements = async (req, res) => {
  try {
    const problemStatements = await prisma.problemStatement.findMany({
      orderBy: { createdAt: 'desc' }
    });

    res.json({ 
      success: true, 
      data: { problemStatements }
    });

  } catch (error) {
    console.error('Get problem statements error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Server error fetching problem statements.' 
    });
  }
};

/**
 * Update problem statement - Admin only
 */
const updateProblemStatement = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, description, trackType } = req.body;

    const problemStatement = await prisma.problemStatement.update({
      where: { id },
      data: {
        ...(title && { title }),
        ...(description && { description }),
        ...(trackType && { trackType })
      }
    });

    res.json({ 
      success: true, 
      message: 'Problem statement updated successfully.',
      data: { problemStatement }
    });

  } catch (error) {
    console.error('Update problem statement error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Server error updating problem statement.' 
    });
  }
};

/**
 * Delete problem statement - Admin only
 */
const deleteProblemStatement = async (req, res) => {
  try {
    const { id } = req.params;

    await prisma.problemStatement.delete({
      where: { id }
    });

    res.json({ 
      success: true, 
      message: 'Problem statement deleted successfully.'
    });

  } catch (error) {
    console.error('Delete problem statement error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Server error deleting problem statement.' 
    });
  }
};

/**
 * Toggle submissions open/closed - Admin only
 */
const toggleSubmissions = async (req, res) => {
  try {
    const { submissionsOpen } = req.body;

    const config = await prisma.systemConfig.upsert({
      where: { id: 'system-config' },
      update: { submissionsOpen },
      create: { id: 'system-config', submissionsOpen, leaderboardVisible: false }
    });

    res.json({ 
      success: true, 
      message: `Submissions ${submissionsOpen ? 'opened' : 'closed'}.`,
      data: { config }
    });

  } catch (error) {
    console.error('Toggle submissions error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Server error toggling submissions.' 
    });
  }
};

/**
 * Toggle leaderboard visibility - Admin only
 */
const toggleLeaderboard = async (req, res) => {
  try {
    const { leaderboardVisible } = req.body;

    const config = await prisma.systemConfig.upsert({
      where: { id: 'system-config' },
      update: { leaderboardVisible },
      create: { id: 'system-config', submissionsOpen: false, leaderboardVisible }
    });

    res.json({ 
      success: true, 
      message: `Leaderboard ${leaderboardVisible ? 'visible' : 'hidden'}.`,
      data: { config }
    });

  } catch (error) {
    console.error('Toggle leaderboard error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Server error toggling leaderboard.' 
    });
  }
};

/**
 * Get system configuration - Admin only
 */
const getSystemConfig = async (req, res) => {
  try {
    let config = await prisma.systemConfig.findUnique({
      where: { id: 'system-config' }
    });

    if (!config) {
      config = await prisma.systemConfig.create({
        data: {
          id: 'system-config',
          submissionsOpen: false,
          leaderboardVisible: false
        }
      });
    }

    res.json({ 
      success: true, 
      data: { config }
    });

  } catch (error) {
    console.error('Get system config error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Server error fetching system configuration.' 
    });
  }
};

/**
 * Get all teams with progress - Admin only
 */
const getAllTeams = async (req, res) => {
  try {
    const teams = await prisma.team.findMany({
      include: {
        leader: {
          select: {
            email: true
          }
        },
        submissions: true,
        scores: {
          include: {
            judge: {
              select: {
                email: true
              }
            }
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    res.json({ 
      success: true, 
      data: { teams }
    });

  } catch (error) {
    console.error('Get all teams error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Server error fetching teams.' 
    });
  }
};

/**
 * Get master leaderboard - Admin only
 */
const getMasterLeaderboard = async (req, res) => {
  try {
    const teams = await prisma.team.findMany({
      where: {
        status: {
          in: ['SUBMITTED', 'EVALUATED']
        }
      },
      include: {
        scores: true,
        submissions: {
          take: 1,
          orderBy: { submittedAt: 'desc' }
        }
      }
    });

    // Calculate average scores for each team
    const leaderboard = teams.map(team => {
      const totalScore = team.scores.reduce((sum, score) => sum + score.totalScore, 0);
      const avgScore = team.scores.length > 0 ? totalScore / team.scores.length : 0;

      return {
        teamId: team.id,
        teamName: team.name,
        track: team.track,
        avgScore: parseFloat(avgScore.toFixed(2)),
        judgeCount: team.scores.length,
        status: team.status,
        submission: team.submissions[0] || null
      };
    }).sort((a, b) => b.avgScore - a.avgScore);

    res.json({ 
      success: true, 
      data: { leaderboard }
    });

  } catch (error) {
    console.error('Get master leaderboard error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Server error fetching leaderboard.' 
    });
  }
};

/**
 * Get all users (Teams and Judges) - Admin only
 */
const getAllUsers = async (req, res) => {
  try {
    const users = await prisma.user.findMany({
      where: {
        role: {
          in: ['TEAM', 'JUDGE']
        }
      },
      select: {
        id: true,
        email: true,
        role: true,
        createdAt: true,
        team: true
      },
      orderBy: { createdAt: 'desc' }
    });

    res.json({ 
      success: true, 
      data: { users }
    });

  } catch (error) {
    console.error('Get all users error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Server error fetching users.' 
    });
  }
};

module.exports = {
  createUser,
  createProblemStatement,
  getAllProblemStatements,
  updateProblemStatement,
  deleteProblemStatement,
  toggleSubmissions,
  toggleLeaderboard,
  getSystemConfig,
  getAllTeams,
  getMasterLeaderboard,
  getAllUsers
};
