import express from "express";
import {body} from "express-validator";
import {validatorRequestError} from "../errors/ErrorHandler.js";
import {insertMeal} from "../controller/ShoppingController.js";

export const router=express.Router();

// Define a route for GET requests to "/list"

router.get("/list",
    (req,res,next)=> res.send("allRounds")
);

router.post("/meal",

    validatorRequestError,
    (req,res,next)=> insertMeal(req.body).then(result => res.json(result)).catch(err => next(err))
);

router.post("/ingredient",
    (req,res,next)=> res.send("allRounds")
);


export default router