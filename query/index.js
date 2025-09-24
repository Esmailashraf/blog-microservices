const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const axios = require('axios');

const app = express();
app.use(bodyParser.json());
app.use(cors());

const posts = {}; // لازم فوق

const handleEvent = (type, data) => {
  if (type === "PostCreated") {
    const { id, title } = data;
    posts[id] = { id, title, comments: [] };
  }

  if (type === "CommentCreated") {
    const { id, content, postId, status } = data;
    const post = posts[postId];
    if (!post) {
      console.warn(`⚠️ Post ${postId} not found for new comment`);
      return;
    }
    post.comments.push({ id, content, status });
  }

  if (type === "CommentUpdated") {
    const { id, content, postId, status } = data;
    const post = posts[postId];
    if (!post) {
      console.warn(`⚠️ Post ${postId} not found for comment update`);
      return;
    }
    const comment = post.comments.find((c) => c.id === id);
    if (comment) {
      comment.status = status;
      comment.content = content;
    }
  }
};

app.get('/posts', (req, res) => {
  res.send(posts);
});

app.post('/events', (req, res) => {
  const { type, data } = req.body;
  handleEvent(type, data);
  res.send({});
});

app.listen(4002, async () => {
  console.log('Query service listening on 4002');
  try {
    const results = await axios.get('http://event-bus-srv:4005/events');
    console.log("Replaying past events...");
    for (let event of results.data) {
      console.log("Processing event:", event.type);
      handleEvent(event.type, event.data);
    }
  } catch (err) {
    console.error("❌ Could not fetch events from event-bus:", err.message);
  }
});
