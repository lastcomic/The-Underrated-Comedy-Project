import { Router, type IRouter } from "express";
import healthRouter from "./health";
import projectsRouter from "./projects";
import articlesRouter from "./articles";
import socialRouter from "./social";
import statsRouter from "./stats";

const router: IRouter = Router();

router.use(healthRouter);
router.use(projectsRouter);
router.use(articlesRouter);
router.use(socialRouter);
router.use(statsRouter);

export default router;
