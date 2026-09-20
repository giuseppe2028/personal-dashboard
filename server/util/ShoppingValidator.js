export const validateDescriptionForLLM = (description) => {
    return !description || description.trim() === "" || isMaleDescription(description);
}



const isMaleDescription = (description) => {
    return description.includes(/[1-3]{1,3}/g) ;
}