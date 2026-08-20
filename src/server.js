require('dotenv').config();
//loads the .env file into memory in order to access the database passwords.
const express = require('express');
const { Pool } = require('pg');
const cors = require('cors');
const bcrypt=require('bcrypt');
const jwt=require('jsonwebtoken');
//Importing express (to catch and service requests), pg (to translate between postgres and server(javscript))
//and cors (to let frontend and backend communicate when on different servers).
const app = express();
//The actuall server where everything would be done. Its like a container for everything happening, Like a physical server but virtual?
app.use(cors());
//Tells the server that allow backend and frontend to communicate at different ports that is allow requests from frontend to reach backend and vice versa.
app.use(express.json());
//Tells express that if a request comes to you with json data in its body like the {email,password},
// turn it into a javascript object so that i can access it.
const pool = new Pool({
  user: process.env.DB_USER,
  host: process.env.DB_HOST,
  database: process.env.DB_NAME,
  password: process.env.DB_PASSWORD,
  port: process.env.DB_PORT,
});
function authenticateToken(req,res,next)
{
  const header=req.headers['authorization'];
  if(!header)
  {
    return res.status(401).json({error:'Invalid'});
  }
  const token=header.split(' ')[1];
  if(!token)
  {
    return res.status(401).json({error:'Invalid'});
  }
  const verify=jwt.verify(
    token,
    process.env.JWT_SECRET,
    (err,decoded)=>
    {
      if(err)
      {
      return res.status(401).json({error:'Invalid'});
      }
      req.user={id:decoded.id,email:decoded.email};
      next();
    }
  );
}
app.get('/api/profile',authenticateToken, async (req,res)=>
{
  return res.status(200).json(req.user);
})
app.post('/api/meetings',authenticateToken,async(req,res)=>
{
  try
  {
  const title=req.body.title;
  const notes=req.body.notes;
  const date=req.body.meeting_date;
  const user_id=req.user.id;
  const result=await pool.query('Insert into meetings(user_id,title,notes,meeting_date) values($1,$2,$3,$4) Returning id,user_id,title,notes,meeting_date',[user_id,title,notes,date]);
  res.status(201).json({meeting:result.rows[0]});
  }
  catch(err)
  {
    console.error(err);
    res.status(500).json({error:'Error storing meeting'});
  }
})
app.get('/api/meetings',authenticateToken,async (req,res)=>
{
  try
  {
    const user_id=req.user.id;
    const meeting_data=await pool.query('Select * from meetings where user_id=$1',[user_id]);
    res.status(200).json(meeting_data.rows);
  }
  catch(err)
  {
    console.error(err);
    res.status(500).json({error:'Error retreiving meetings'});
  }
})
app.get('/api/meetings/:id',authenticateToken, async (req,res)=>
{
  try
  {
  const meeting_id=req.params.id;
  const user_id=req.user.id;
  const result=await pool.query('Select * from meetings WHERE id=$1 and user_id=$2',[meeting_id,user_id]);
  if(result.rows.length==0)
  {
    return res.status(404).json({error:'Error fetching meeting'});
  }
  res.status(200).json(result.rows[0]);
}
catch(err)
{
  console.error(err);
  res.status(400).json({error:'Error'});
}
})
app.delete('/api/meetings/:id',authenticateToken,async (req,res)=>
{
  try
  {
  const meeting_id=req.params.id;
  const user_id=req.user.id;
  const result=await pool.query('Delete from meetings WHERE id=$1 and user_id=$2 Returning *',[meeting_id,user_id]);
  if(result.rows.length==0)
  {
    return res.status(404).json({error:'Error fetching meeting'});
  }
  res.status(201).json(result.rows[0]);
}
catch(err)
{
  console.error(err);
  res.status(400).json({error:'Error'});
}
})
app.post('/api/action-items',authenticateToken,async (req,res)=>
{
  try
  {
  const meeting_id=req.body.meeting_id;
  const task=req.body.task;
  const assignee=req.body.assignee;
  const due_date=req.body.due_date;
  const user_id=req.user.id;
  const result=await pool.query('Insert into action_items(meeting_id,user_id,task,assignee,due_date) values ($1,$2,$3,$4,$5) Returning *',[meeting_id,user_id,task,assignee,due_date]);
   if(result.rows.length==0)
  {
    return res.status(404).json({error:'Error storing meeting'});
  }
  res.status(201).json(result.rows[0]);
}
catch(err)
{
  console.error(err);
  res.status(400).json({error:'Error'});
}
})
app.post('/api/auth/signup',async (req,res) =>
{
    try{
    const {email,password}=req.body;
    const hashed_password=await bcrypt.hash(password,10);
    const result=await pool.query('Insert into users (email,password_hash) values($1,$2) Returning id,email',[email,hashed_password]);
    res.status(201).json({user:result.rows[0]});
}
catch(err)
{
    console.log(err);
    res.status(500).json({error:'Signup Failed'});
}
});
app.post('/api/auth/login',async (req,res)=>
{
    try
    {
      const {email,password}=req.body;
      const result=await pool.query('Select * from users WHERE email=$1',[email]);
      if (result.rows.length==0)
      {
        return res.status(401).json({error:'Invalid email or password'});
      }
      const user=result.rows[0];
      const passwordmatch=await bcrypt.compare(password,user.password_hash);
      if(!passwordmatch)
      {
        return res.status(401).json({error:'Invalid email or password'});
      }
      const token=jwt.sign(
        {id:user.id,email:user.email},
        process.env.JWT_SECRET,
        {expiresIn: '24h'}
      );
      res.json({token});
        }
        catch(err)
        {
          console.error(err);
          res.status(500).json({error:'Login Failed'});
        }
})
//This is like basically creating an object that contains necessary information to connect to postgresql so that we can use this object directly to access the database.
app.get('/health', (req, res) => {
  res.json({ status: 'UP' });
});
//This route is used when the user goes to /health. When the user sends a get request, run this function.
//The incoming request is 'req' and you send back the response in 'res' whatever json data you wanna send back as reponse.
const PORT = process.env.PORT || 5000;
app.get('/db-test', async (req, res) => {
  try {
    const result = await pool.query('SELECT NOW()');
    res.json({ dbTime: result.rows[0].now });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database connection failed' });
  }
});
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
//app.listen is basically asking node.js to listen to any requests coming to the server.