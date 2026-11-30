suppressPackageStartupMessages({
  library(jsonlite)
  library(preventr)
})

set.seed(20261130)

raw_table_for <- function(horizon) {
  ns <- asNamespace("preventr")
  if (horizon == "10yr") get("base_10yr", envir = ns) else get("base_30yr", envir = ns)
}

prep_terms_fn <- get("prep_terms", envir = asNamespace("preventr"))

unrounded_outcomes <- function(dat, horizon, units) {
  terms <- prep_terms_fn(dat, model = "base", units = units)
  if (horizon == "10yr") {
    terms <- terms[setdiff(names(terms), "age_squared")]
  }
  tbl <- raw_table_for(horizon)
  prefix <- paste0(dat$sex, "_")
  outcome_map <- c(
    total_cvd = "total_cvd",
    ascvd = "ascvd",
    hf = "heart_failure"
  )
  out <- list()
  for (json_name in names(outcome_map)) {
    r_name <- outcome_map[[json_name]]
    col <- paste0(prefix, r_name)
    stopifnot(col %in% colnames(tbl))
    lo <- sum(tbl[[col]] * terms)
    prob <- exp(lo) / (1 + exp(lo))
    out[[json_name]] <- prob
  }
  out
}

build_case <- function(id, age, sex, sbp, total_c, hdl_c, bmi, egfr, dm, smoking, bp_tx, statin, units, horizon) {
  dat <- data.frame(
    age = age,
    sex = sex,
    sbp = sbp,
    total_c = total_c,
    hdl_c = hdl_c,
    bmi = bmi,
    egfr = egfr,
    dm = dm,
    smoking = smoking,
    bp_tx = bp_tx,
    statin = statin,
    stringsAsFactors = FALSE
  )

  est <- preventr::estimate_risk(
    age = age,
    sex = sex,
    sbp = sbp,
    bp_tx = bp_tx,
    total_c = total_c,
    hdl_c = hdl_c,
    statin = statin,
    dm = dm,
    smoking = smoking,
    egfr = egfr,
    bmi = bmi,
    model = "base",
    time = horizon,
    chol_unit = units,
    quiet = TRUE
  )

  stopifnot(is.na(est$input_problems[[1]]))
  unrounded <- unrounded_outcomes(dat, horizon, units)

  list(
    id = id,
    horizon = horizon,
    units = units,
    input = list(
      ageYears = age,
      sex = sex,
      systolicBpMmHg = sbp,
      totalCholesterol = total_c,
      hdlCholesterol = hdl_c,
      bmi = bmi,
      egfrMlMin = egfr,
      hasDiabetes = as.logical(dm),
      isCurrentSmoker = as.logical(smoking),
      onBpMeds = as.logical(bp_tx),
      onStatin = as.logical(statin)
    ),
    expectedRounded = list(
      total_cvd = as.numeric(est$total_cvd[[1]]),
      ascvd = as.numeric(est$ascvd[[1]]),
      hf = as.numeric(est$heart_failure[[1]])
    ),
    expectedUnrounded = list(
      total_cvd = unrounded$total_cvd,
      ascvd = unrounded$ascvd,
      hf = unrounded$hf
    )
  )
}

boundary_cases <- list(
  list(age = 30, sex = "female", sbp = 90, total_c = 130, hdl_c = 20, bmi = 18.5, egfr = 15, dm = FALSE, smoking = FALSE, bp_tx = FALSE, statin = FALSE, units = "mg/dL", horizon = "10yr"),
  list(age = 30, sex = "male", sbp = 90, total_c = 130, hdl_c = 20, bmi = 18.5, egfr = 15, dm = FALSE, smoking = FALSE, bp_tx = FALSE, statin = FALSE, units = "mg/dL", horizon = "30yr"),
  list(age = 79, sex = "female", sbp = 180, total_c = 320, hdl_c = 100, bmi = 39.9, egfr = 140, dm = TRUE, smoking = TRUE, bp_tx = TRUE, statin = TRUE, units = "mg/dL", horizon = "10yr"),
  list(age = 79, sex = "male", sbp = 180, total_c = 320, hdl_c = 100, bmi = 39.9, egfr = 140, dm = TRUE, smoking = TRUE, bp_tx = TRUE, statin = TRUE, units = "mg/dL", horizon = "10yr"),
  list(age = 59, sex = "female", sbp = 110, total_c = 200, hdl_c = 50, bmi = 30.0, egfr = 60, dm = FALSE, smoking = TRUE, bp_tx = TRUE, statin = FALSE, units = "mg/dL", horizon = "30yr"),
  list(age = 59, sex = "male", sbp = 110, total_c = 200, hdl_c = 50, bmi = 30.0, egfr = 60, dm = TRUE, smoking = FALSE, bp_tx = FALSE, statin = TRUE, units = "mg/dL", horizon = "30yr"),
  list(age = 60, sex = "female", sbp = 109, total_c = 190, hdl_c = 45, bmi = 29.9, egfr = 59, dm = FALSE, smoking = FALSE, bp_tx = TRUE, statin = TRUE, units = "mg/dL", horizon = "10yr"),
  list(age = 60, sex = "male", sbp = 111, total_c = 210, hdl_c = 55, bmi = 30.1, egfr = 61, dm = TRUE, smoking = TRUE, bp_tx = FALSE, statin = FALSE, units = "mg/dL", horizon = "10yr"),
  list(age = 45, sex = "female", sbp = 130, total_c = 3.36, hdl_c = 0.52, bmi = 25.0, egfr = 90, dm = FALSE, smoking = FALSE, bp_tx = FALSE, statin = FALSE, units = "mmol/L", horizon = "10yr"),
  list(age = 45, sex = "male", sbp = 130, total_c = 8.28, hdl_c = 2.59, bmi = 25.0, egfr = 90, dm = TRUE, smoking = TRUE, bp_tx = TRUE, statin = TRUE, units = "mmol/L", horizon = "30yr"),
  list(age = 55, sex = "female", sbp = 110, total_c = 4.8, hdl_c = 1.3, bmi = 25.0, egfr = 90, dm = FALSE, smoking = FALSE, bp_tx = FALSE, statin = FALSE, units = "mmol/L", horizon = "10yr"),
  list(age = 55, sex = "male", sbp = 110, total_c = 4.8, hdl_c = 1.3, bmi = 25.0, egfr = 90, dm = FALSE, smoking = FALSE, bp_tx = FALSE, statin = FALSE, units = "mmol/L", horizon = "30yr")
)

cases <- list()
idx <- 1L

for (b in boundary_cases) {
  cases[[idx]] <- build_case(
    sprintf("boundary-%03d", idx),
    b$age, b$sex, b$sbp, b$total_c, b$hdl_c, b$bmi, b$egfr,
    b$dm, b$smoking, b$bp_tx, b$statin, b$units, b$horizon
  )
  idx <- idx + 1L
}

# 228 stratified random cases -> 240 total cases across both horizons, sexes, units, splines
for (k in seq_len(228L)) {
  horizon <- if (k %% 2L == 1L) "10yr" else "30yr"
  sex <- if (((k + 1L) %/% 2L) %% 2L == 1L) "female" else "male"
  units <- if (k %% 3L == 0L) "mmol/L" else "mg/dL"

  age <- if (horizon == "10yr") sample(30:79, 1L) else sample(30:59, 1L)
  sbp <- round(runif(1L, 90, 180), 0)
  bmi <- round(runif(1L, 18.5, 39.9), 1)
  egfr <- round(runif(1L, 15, 140), 0)

  if (units == "mg/dL") {
    hdl_c <- sample(20:100, 1L)
    min_total <- max(130L, hdl_c + 15L)
    total_c <- sample(min_total:320L, 1L)
  } else {
    hdl_c <- round(runif(1L, 0.52, 2.59), 2)
    min_total <- max(3.36, hdl_c + 0.5)
    total_c <- round(runif(1L, min_total, 8.28), 2)
  }

  dm <- as.logical(rbinom(1L, 1L, 0.35))
  smoking <- as.logical(rbinom(1L, 1L, 0.35))
  bp_tx <- as.logical(rbinom(1L, 1L, 0.45))
  statin <- as.logical(rbinom(1L, 1L, 0.45))

  cases[[idx]] <- build_case(
    sprintf("random-%03d", k),
    age, sex, sbp, total_c, hdl_c, bmi, egfr,
    dm, smoking, bp_tx, statin, units, horizon
  )
  idx <- idx + 1L
}

payload <- list(
  generatedAt = "2026-11-30",
  preventrVersion = as.character(packageVersion("preventr")),
  model = "base",
  caseCount = length(cases),
  cases = cases
)

dir.create("tests/parity/fixtures", recursive = TRUE, showWarnings = FALSE)
out_path <- "tests/parity/fixtures/preventr-reference.json"
json_str <- jsonlite::toJSON(payload, auto_unbox = TRUE, digits = 15, pretty = TRUE)
writeLines(json_str, out_path, useBytes = TRUE)
cat(sprintf("Generated %d preventr parity fixtures -> %s\n", length(cases), out_path))
