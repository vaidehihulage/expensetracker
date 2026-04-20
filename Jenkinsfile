pipeline {
    agent any
    stages {
        // We skip the manual 'Clone' stage because Jenkins does it automatically 
        // at the "(Declarative: Checkout SCM)" step you see in your logs.
        
        stage('Build Project') {
            steps {
                // 'bat' is the command for Windows Batch scripts
                bat 'echo Building the project...' 
            }
        }
        stage('Test Application') {
            steps {
                bat 'echo Running tests...'
            }
        }
    }
}