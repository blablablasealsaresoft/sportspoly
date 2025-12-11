import { Router, Request, Response } from 'express';
import { AuthService } from '../services/AuthService';
import { z } from 'zod';

const router = Router();

const RegisterSchema = z.object({
  username: z.string().min(3).max(50),
  email: z.string().email(),
  password: z.string().min(8),
});

const LoginSchema = z.object({
  email: z.string().email(),
  password: z.string(),
});

router.post('/register', async (req: Request, res: Response) => {
  try {
    const data = RegisterSchema.parse(req.body);
    const result = await AuthService.register(data.username, data.email, data.password);
    
    res.status(201).json(result);
  } catch (error: any) {
    res.status(400).json({
      error: 'Registration failed',
      message: error.message,
    });
  }
});

router.post('/login', async (req: Request, res: Response) => {
  try {
    const data = LoginSchema.parse(req.body);
    const result = await AuthService.login(data.email, data.password);
    
    res.json(result);
  } catch (error: any) {
    res.status(401).json({
      error: 'Login failed',
      message: error.message,
    });
  }
});

export default router;

