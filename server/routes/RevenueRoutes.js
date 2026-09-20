import express from "express";

export const router=express.Router()



router.get("/list",
    (req,res,next)=> res.send("allRounds")
);

router.post("/",
    (req,res,next)=> res.send("allRounds")
);

router.post("/excel/generate",
    (req,res,next)=> res.send("allRounds")
);

export default router