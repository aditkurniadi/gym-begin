$baseUrl = "http://localhost:8080/api/v1"

# Generate a random email
$randomNum = Get-Random -Minimum 1000 -Maximum 9999
$email = "testuser_$randomNum@example.com"
$password = "P@ssw0rd123!"

Write-Output "1. Registering user: $email"
$registerBody = @{
    email = $email
    password = $password
} | ConvertTo-Json
$registerResponse = Invoke-RestMethod -Uri "$baseUrl/auth/register" -Method Post -Body $registerBody -ContentType "application/json"
Write-Output "Register Success: $($registerResponse | ConvertTo-Json -Depth 5)"

Write-Output "2. Logging in..."
$loginBody = @{
    email = $email
    password = $password
} | ConvertTo-Json
$loginResponse = Invoke-RestMethod -Uri "$baseUrl/auth/login" -Method Post -Body $loginBody -ContentType "application/json"
$token = $loginResponse.access_token
Write-Output "Login Success. Token retrieved."

$headers = @{
    Authorization = "Bearer $token"
}

Write-Output "3. Patching profile with body_weight_kg as numeric..."
$profileBody = @{
    display_name = "Power Tester"
    experience_level = "beginner"
    goal = "muscle_gain"
    body_weight_kg = 78.5
    training_days_per_week = 3
    onboarding_completed = $true
} | ConvertTo-Json
$profileResponse = Invoke-RestMethod -Uri "$baseUrl/profile" -Method Patch -Headers $headers -Body $profileBody -ContentType "application/json"
Write-Output "Profile Patch Success: $($profileResponse | ConvertTo-Json -Depth 5)"

Write-Output "4. Fetching exercises..."
$exercisesResponse = Invoke-RestMethod -Uri "$baseUrl/exercises" -Method Get -Headers $headers
Write-Output "Exercises fetched: $($exercisesResponse.data.Count) exercises found."

Write-Output "5. Generating weekly plan..."
$planResponse = Invoke-RestMethod -Uri "$baseUrl/plans/generate" -Method Post -Headers $headers -ContentType "application/json" -Body "{}"
Write-Output "Weekly plan generated: $($planResponse | ConvertTo-Json -Depth 5)"

# Get first session
$session = $planResponse.sessions[0]
$sessionId = $session.id
$exerciseId = $session.exercises[0].exercise_id

Write-Output "6. Starting workout session $sessionId..."
$workoutResponse = Invoke-RestMethod -Uri "$baseUrl/sessions/$sessionId/start-workout" -Method Post -Headers $headers -ContentType "application/json" -Body "{}"
$workoutSessionId = $workoutResponse.id
Write-Output "Workout started. Session ID: $workoutSessionId"

Write-Output "7. Logging a set for exercise $exerciseId..."
$setLogBody = @{
    exercise_id = $exerciseId
    set_number = 1
    reps = 10
    weight_kg = 20.0
    rpe = 8
} | ConvertTo-Json
$setLogResponse = Invoke-RestMethod -Uri "$baseUrl/workouts/$workoutSessionId/set-logs" -Method Post -Headers $headers -Body $setLogBody -ContentType "application/json"
Write-Output "Set logged: $($setLogResponse | ConvertTo-Json -Depth 5)"

Write-Output "8. Logging food..."
$foodLogBody = @{
    food_item = @{
        name = "Chicken Breast"
        serving_size_g = 100.0
        protein_g = 31.0
        carbs_g = 0.0
        fat_g = 3.6
        calories = 165.0
    }
    logged_date = (Get-Date -Format "yyyy-MM-dd")
    meal_type = "lunch"
    servings = 1.5
} | ConvertTo-Json
$foodLogResponse = Invoke-RestMethod -Uri "$baseUrl/nutrition/logs" -Method Post -Headers $headers -Body $foodLogBody -ContentType "application/json"
Write-Output "Food logged: $($foodLogResponse | ConvertTo-Json -Depth 5)"

Write-Output "9. Fetching nutrition summary..."
$date = Get-Date -Format "yyyy-MM-dd"
$summaryResponse = Invoke-RestMethod -Uri "$baseUrl/nutrition/summary?date=$date" -Method Get -Headers $headers
Write-Output "Nutrition summary: $($summaryResponse | ConvertTo-Json -Depth 5)"

Write-Output "Verification complete!"
