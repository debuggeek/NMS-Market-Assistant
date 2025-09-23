#!/usr/bin/env tsx
/* eslint-disable no-console */

import { execSync } from 'child_process'
import { existsSync } from 'fs'
import path from 'path'

interface TestResult {
  testSuite: string
  passed: boolean
  duration: number
  coverage?: number
  errors?: string[]
}

class CITestRunner {
  private results: TestResult[] = []

  constructor(private _verbose = false) {}

  private log(
    message: string,
    level: 'info' | 'success' | 'error' | 'warn' = 'info'
  ) {
    if (!this._verbose && level === 'info') return

    const colors = {
      info: '\x1b[36m', // Cyan
      success: '\x1b[32m', // Green
      error: '\x1b[31m', // Red
      warn: '\x1b[33m', // Yellow
      reset: '\x1b[0m',
    }

    const prefix = {
      info: '[INFO]',
      success: '[✓]',
      error: '[✗]',
      warn: '[!]',
    }

    console.log(`${colors[level]}${prefix[level]} ${message}${colors.reset}`)
  }

  private async runTestSuite(
    name: string,
    command: string
  ): Promise<TestResult> {
    this.log(`Running ${name} tests...`)
    const startTime = Date.now()

    try {
      const output = execSync(command, {
        encoding: 'utf8',
        stdio: this._verbose ? 'inherit' : 'pipe',
        timeout: 300000, // 5 minutes timeout
      })

      const duration = Date.now() - startTime
      const result: TestResult = {
        testSuite: name,
        passed: true,
        duration,
      }

      // Extract coverage if available
      if (output.includes('% Coverage')) {
        const coverageMatch = output.match(
          /All files[^|]*\|[^|]*\|[^|]*\|[^|]*\|[^|]*([0-9.]+)/
        )
        if (coverageMatch) {
          result.coverage = parseFloat(coverageMatch[1])
        }
      }

      this.log(`${name} tests passed (${duration}ms)`, 'success')
      return result
    } catch (error: any) {
      const duration = Date.now() - startTime
      const result: TestResult = {
        testSuite: name,
        passed: false,
        duration,
        errors: [error.message || error.toString()],
      }

      this.log(`${name} tests failed (${duration}ms)`, 'error')
      if (this._verbose && error.stdout) {
        console.log(error.stdout)
      }
      if (error.stderr) {
        console.error(error.stderr)
      }

      return result
    }
  }

  private async runLinting(): Promise<TestResult> {
    this.log('Running linting checks...')
    const startTime = Date.now()

    try {
      execSync('npm run lint:check', {
        encoding: 'utf8',
        stdio: this._verbose ? 'inherit' : 'pipe',
      })

      const duration = Date.now() - startTime
      this.log(`Linting passed (${duration}ms)`, 'success')

      return {
        testSuite: 'Linting',
        passed: true,
        duration,
      }
    } catch (error: any) {
      const duration = Date.now() - startTime
      this.log(`Linting failed (${duration}ms)`, 'error')

      return {
        testSuite: 'Linting',
        passed: false,
        duration,
        errors: [error.message || error.toString()],
      }
    }
  }

  private async runTypeChecking(): Promise<TestResult> {
    this.log('Running type checking...')
    const startTime = Date.now()

    try {
      execSync('npm run typecheck', {
        encoding: 'utf8',
        stdio: this._verbose ? 'inherit' : 'pipe',
      })

      const duration = Date.now() - startTime
      this.log(`Type checking passed (${duration}ms)`, 'success')

      return {
        testSuite: 'TypeScript',
        passed: true,
        duration,
      }
    } catch (error: any) {
      const duration = Date.now() - startTime
      this.log(`Type checking failed (${duration}ms)`, 'error')

      return {
        testSuite: 'TypeScript',
        passed: false,
        duration,
        errors: [error.message || error.toString()],
      }
    }
  }

  private async runBuild(): Promise<TestResult> {
    this.log('Running build...')
    const startTime = Date.now()

    try {
      execSync('npm run build', {
        encoding: 'utf8',
        stdio: this._verbose ? 'inherit' : 'pipe',
      })

      const duration = Date.now() - startTime
      this.log(`Build passed (${duration}ms)`, 'success')

      return {
        testSuite: 'Build',
        passed: true,
        duration,
      }
    } catch (error: any) {
      const duration = Date.now() - startTime
      this.log(`Build failed (${duration}ms)`, 'error')

      return {
        testSuite: 'Build',
        passed: false,
        duration,
        errors: [error.message || error.toString()],
      }
    }
  }

  private generateReport(): void {
    const totalDuration = this.results.reduce(
      (sum, result) => sum + result.duration,
      0
    )
    const passedTests = this.results.filter(r => r.passed).length
    const failedTests = this.results.filter(r => !r.passed).length
    const overallPassed = failedTests === 0

    console.log('\n' + '='.repeat(60))
    console.log('CI TEST RESULTS SUMMARY')
    console.log('='.repeat(60))

    this.results.forEach(result => {
      const status = result.passed ? '✓' : '✗'
      const color = result.passed ? '\x1b[32m' : '\x1b[31m'
      const coverage = result.coverage ? ` (${result.coverage}% coverage)` : ''

      console.log(
        `${color}${status} ${result.testSuite}\x1b[0m - ${result.duration}ms${coverage}`
      )

      if (!result.passed && result.errors) {
        result.errors.forEach(error => {
          console.log(`    Error: ${error.split('\n')[0]}`)
        })
      }
    })

    console.log('\n' + '-'.repeat(60))
    console.log(`Total: ${this.results.length} test suites`)
    console.log(`✓ Passed: ${passedTests}`)
    console.log(`✗ Failed: ${failedTests}`)
    console.log(`Total time: ${(totalDuration / 1000).toFixed(2)}s`)
    console.log('-'.repeat(60))

    if (overallPassed) {
      this.log('All tests passed! 🎉', 'success')
    } else {
      this.log('Some tests failed! ❌', 'error')
    }
  }

  async runAll(): Promise<boolean> {
    this.log('Starting CI test pipeline...', 'info')

    try {
      // Step 1: Static Analysis
      this.results.push(await this.runLinting())
      this.results.push(await this.runTypeChecking())

      // Step 2: Build
      this.results.push(await this.runBuild())

      // Step 3: Unit Tests
      this.results.push(
        await this.runTestSuite(
          'Unit Tests',
          'npm run test:coverage -- --run tests/unit'
        )
      )

      // Step 4: Integration Tests (if they exist)
      if (existsSync(path.join(process.cwd(), 'tests/integration'))) {
        this.results.push(
          await this.runTestSuite(
            'Integration Tests',
            'npm run test -- --run tests/integration'
          )
        )
      }

      // Step 5: End-to-End Tests (if they exist)
      if (existsSync(path.join(process.cwd(), 'tests/e2e'))) {
        this.results.push(
          await this.runTestSuite(
            'E2E Tests',
            'npm run test -- --run tests/e2e'
          )
        )
      }

      // Step 6: Performance Tests (optional, only run if requested)
      if (process.env.RUN_PERFORMANCE_TESTS === 'true') {
        if (existsSync(path.join(process.cwd(), 'tests/performance'))) {
          this.results.push(
            await this.runTestSuite(
              'Performance Tests',
              'npm run test -- --run tests/performance'
            )
          )
        }
      }
    } catch (error) {
      this.log(`Unexpected error in CI pipeline: ${error}`, 'error')
      return false
    } finally {
      this.generateReport()
    }

    // Return true only if all tests passed
    return this.results.every(result => result.passed)
  }

  async runQuick(): Promise<boolean> {
    this.log('Starting quick CI check...', 'info')

    // Run only essential checks for development
    this.results.push(await this.runLinting())
    this.results.push(await this.runTypeChecking())
    this.results.push(
      await this.runTestSuite(
        'Unit Tests',
        'npm run test -- --run tests/unit --reporter=basic'
      )
    )

    this.generateReport()
    return this.results.every(result => result.passed)
  }
}

// CLI execution
async function main() {
  const args = process.argv.slice(2)
  const mode = args.includes('--quick') ? 'quick' : 'full'
  const verbose = args.includes('--verbose') || args.includes('-v')

  const runner = new CITestRunner(verbose)

  let success = false

  if (mode === 'quick') {
    success = await runner.runQuick()
  } else {
    success = await runner.runAll()
  }

  process.exit(success ? 0 : 1)
}

if (require.main === module) {
  main().catch(console.error)
}

export { CITestRunner }
