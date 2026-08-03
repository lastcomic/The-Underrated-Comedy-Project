import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import candidatesRouter from "./candidates";
import researchRouter from "./research";
import sourcesRouter from "./sources";
import scoresRouter from "./scores";
import articlesRouter from "./articles";
import socialRouter from "./social";
import memoryRouter from "./memory";
import publicRouter from "./public";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(candidatesRouter);
router.use(researchRouter);
router.use(sourcesRouter);
router.use(scoresRouter);
router.use(articlesRouter);
router.use(socialRouter);
router.use(memoryRouter);
router.use(publicRouter);

export default router;
