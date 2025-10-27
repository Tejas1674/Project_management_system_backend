const { GoogleGenerativeAI } = require("@google/generative-ai");
const Task = require("../models/Task");
const Project = require("../models/Project");

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const model = genAI.getGenerativeModel({model: "gemini-2.5-flash"});

// Summarize project tasks
exports.summarizeProject = async (req, res) => {
  try {
    const { projectId } = req.params;

    // Get project details
    const project = await Project.findById(projectId);
    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found",
      });
    }

    // Get all tasks for the project
    const tasks = await Task.find({ projectId });

    // Prepare data for AI
    const tasksByStatus = {
      todo: tasks.filter((t) => t.status === "todo"),
      inprogress: tasks.filter((t) => t.status === "inprogress"),
      done: tasks.filter((t) => t.status === "done"),
    };

    const prompt = `You are a project management assistant. Analyze the following project and provide a comprehensive summary:

Project Name: ${project.name}
Project Description: ${project.description}

Tasks Breakdown:
- To Do (${tasksByStatus.todo.length} tasks):
${tasksByStatus.todo.map((t) => `  • ${t.title}: ${t.description}`).join("\n")}

- In Progress (${tasksByStatus.inprogress.length} tasks):
${tasksByStatus.inprogress
  .map((t) => `  • ${t.title}: ${t.description}`)
  .join("\n")}

- Done (${tasksByStatus.done.length} tasks):
${tasksByStatus.done.map((t) => `  • ${t.title}: ${t.description}`).join("\n")}

Please provide:
1. A brief project overview
2. Progress analysis (completion percentage and insights)
3. Key priorities and recommendations
4. Potential blockers or concerns

Keep the summary concise and actionable.`;

    const result = await model.generateContent(prompt);
    const summary = result.response.text();
    res.json({
      success: true,
      data: {
        summary,
        statistics: {
          totalTasks: tasks.length,
          todo: tasksByStatus.todo.length,
          inProgress: tasksByStatus.inprogress.length,
          done: tasksByStatus.done.length,
          completionRate:
            tasks.length > 0
              ? Math.round((tasksByStatus.done.length / tasks.length) * 100)
              : 0,
        },
      },
    });
  } catch (error) {
    console.error("AI Summarize Error:", error);
    res.status(500).json({
      success: false,
      message: "Error generating summary",
      error: error.message,
    });
  }
};

// Answer questions about a specific task
exports.answerTaskQuestion = async (req, res) => {
  try {
    const { taskId } = req.params;
    const { question } = req.body;

    if (!question) {
      return res.status(400).json({
        success: false,
        message: "Question is required",
      });
    }

    // Get task details
    const task = await Task.findById(taskId);
    if (!task) {
      return res.status(404).json({
        success: false,
        message: "Task not found",
      });
    }

    // Get project context
    const project = await Project.findById(task.projectId);

    const prompt = `You are a helpful project management assistant. Answer the following question about a task:

Project Context:
- Project Name: ${project.name}
- Project Description: ${project.description}

Task Details:
- Title: ${task.title}
- Description: ${task.description}
- Status: ${task.status}

User Question: ${question}

Provide a helpful, specific answer based on the task and project context. If you need more information to answer accurately, mention what additional details would be helpful.`;

    const model = genAI.getGenerativeModel({model: "gemini-2.5-flash"});
    const result = await model.generateContent(prompt);
    const response = await result.response;
    const answer = response.text();

    res.json({
      success: true,
      data: {
        question,
        answer,
        taskContext: {
          title: task.title,
          status: task.status,
        },
      },
    });
  } catch (error) {
    console.error("AI Q&A Error:", error);
    res.status(500).json({
      success: false,
      message: "Error generating answer",
      error: error.message,
    });
  }
};

// Get AI suggestions for task improvement
exports.getTaskSuggestions = async (req, res) => {
  try {
    const { taskId } = req.params;

    const task = await Task.findById(taskId);
    if (!task) {
      return res.status(404).json({
        success: false,
        message: "Task not found",
      });
    }

    const prompt = `As a project management expert, analyze this task and provide actionable suggestions:

Task: ${task.title}
Description: ${task.description}
Current Status: ${task.status}

Provide:
1. 3-5 specific action items to complete this task
2. Potential dependencies or prerequisites
3. Estimated complexity (low/medium/high) with brief reasoning
4. Any risks or considerations

Format as a structured, easy-to-read response.`;

    const model = genAI.getGenerativeModel({model: "gemini-2.5-flash"});
    const result = await model.generateContent(prompt);
    const response = await result.response;
    const suggestions = response.text();

    res.json({
      success: true,
      data: {
        taskTitle: task.title,
        suggestions,
      },
    });
  } catch (error) {
    console.error("AI Suggestions Error:", error);
    res.status(500).json({
      success: false,
      message: "Error generating suggestions",
      error: error.message,
    });
  }
};
