import express from "express";
import {body} from "express-validator";
import {validatorRequestError} from "../errors/ErrorHandler.js";
import {insertMeal, getAllMeals} from "../controller/ShoppingController.js";


export const router=express.Router();

// Define a route for GET requests to "/list"

router.get("/list",
    (req,res,next)=> getAllMeals(req.query).then(result => res.json(result)).catch(err => next(err))
);

router.get("/list/:id",
    (req,res,next)=> getSingleMeal(req.params.id).then(result => res.json(result)).catch(err => next(err))
);

router.post("/meal",
    body("name").isString().notEmpty(),
    validatorRequestError,
    (req,res,next)=> insertMeal(req.body).then(result => res.json(result)).catch(err => next(err))
);

router.post("/ingredient",
    (req,res,next)=> res.send("allRounds")
);


export default router