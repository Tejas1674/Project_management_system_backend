const express = require('express');
const router = express.Router();
const {
  summarizeProject,
  answerTaskQuestion,
  getTaskSuggestions
} = require('../controllers/aiController');

router.get('/summarize/:projectId', summarizeProject);
router.post('/question/:taskId', answerTaskQuestion);
router.get('/suggestions/:taskId', getTaskSuggestions);

module.exports = router;