import React from 'react'

const History = () => {
  return (
    <section className="history_area p_120">
      <div className="container">
        <div className="main_title">
          <h2>Our History</h2>
          <p>How a handful of neighborhood training runs grew into a vibrant Peninsula running community</p>
        </div>

        <div className="row row_odd align-items-center py-4 my-3">
          <div className="ml-lg-auto col-lg-4 col-12">
            <img
              className="img-fluid history_photo d-block mx-auto"
              src="img/about-us/taco-run.png"
              alt="Taco run"
            />
          </div>

          <div className="col-lg-5 offset-lg-1 mr-lg-auto pt-lg-0 pt-4">
            <span className="history_milestone_pill">Summer 2018</span>
            <p>
              Our club history starts in the Summer of 2018, with the inaugural
              Belmont Water Dog Run. Then Mayor, Doug Kim, had been working with
              Stephanie Davies and the Belmont Chamber of commerce to start this
              new local race.
            </p>
            <p>
              The weeks following up to the event, there were several “training
              runs” meeting at Water Dog Tavern; running up Lake Road Trail and
              ending with a social hour in the Beer Garden. Attendance for these
              events were between 20-30 people.
            </p>
          </div>
        </div>

        <div className="row row_even align-items-center py-4 my-4">
          <div className="ml-lg-auto col-lg-5 order-1 order-lg-0 pt-lg-0 pt-4">
            <span className="history_milestone_pill">Fall 2018</span>
            <p>
              The first Water Dog Run itself was a resounding success, with over
              900 runners (and dogs) coming out! It was apparent that Belmont
              had a very strong running contingent, but the area itself did not
              really have a focal running club.
            </p>
            <p>
              Doug began to work with Theresa Saito at the Belmont Library to
              begin coordinating Thursday Evening Group runs as the official
              paperwork started to get filed.
            </p>
          </div>

          <div className="col-lg-4 offset-lg-1 mr-lg-auto order-0 order-lg-1">
            <img
              className="img-fluid history_photo d-block mx-auto"
              src="img/about-us/library.png"
              alt="Library"
            />
          </div>
        </div>

        <div className="row row_odd align-items-center py-4 my-4">
          <div className="ml-lg-auto col-lg-4">
            <img
              className="img-fluid history_photo d-block mx-auto"
              src="img/about-us/trail.png"
              alt="Trail"
            />
          </div>

          <div className="col-lg-5 offset-lg-1 mr-lg-auto pt-lg-0 pt-4">
            <span className="history_milestone_pill">December 2018</span>
            <p>
              We held our first official run on December 6th as Belmont Runners.
            </p>
            <p>
              Over the months, we grew dramatically. The library ended its
              formal partnership with us and we looked to expand our horizons.
              Our first board formed with Doug Kim, Jon VanHorn, Kelsey Homyk,
              Oron Nadiv, Shelly Kim and Theresa Saito.
            </p>
            <p>
              The club went from meeting every other Saturday to hosting four
              runs every week. We added special event runs, beer runs, fitness
              classes – and at every turn the club was there to support us.
            </p>
          </div>
        </div>

        <div className="row row_even align-items-center py-4 my-4">
          <div className="ml-lg-auto col-lg-5 order-1 order-lg-0 pt-lg-0 pt-4">
            <span className="history_milestone_pill">2020</span>
            <p>
              We were looking to bigger and better things for 2020, until the
              pandemic changed everything. All runs were suspended and many of
              the local parks were closed. The club held a couple of virtual
              happy hours and even a running-movie night to keep our members
              engaged. We cautiously began to regroup in July as numbers started
              decreasing, but that was short lived, and we suspended runs again
              in November.
            </p>
          </div>

          <div className="col-lg-4 offset-lg-1 mr-lg-auto order-0 order-lg-1">
            <img
              className="img-fluid history_photo d-block mx-auto"
              src="img/about-us/happy-hour.png"
              alt="Happy hour"
            />
          </div>
        </div>

        <div className="row row_odd align-items-center py-4 my-4">
          <div className="ml-lg-auto col-lg-4">
            <img
              className="img-fluid history_photo d-block mx-auto"
              src="img/about-us/two-runners.png"
              alt="Two runners"
            />
          </div>

          <div className="col-lg-5 offset-lg-1 mr-lg-auto pt-lg-0 pt-4">
            <span className="history_milestone_pill">2021 &amp; Beyond</span>
            <p>
              Towards the end of 2020, our board saw its first major shifts as
              Doug, Shelly, and Oron stepped down from their board positions
              during the pandemic. Jon VanHorn stepped in as club president and
              the Board was expanded from five to seven members.
            </p>
            <p>
              By June of 2021, our club was back in full swing. Our events
              coordinator Erica began to reach out to running product vendors
              and we actually began to receive responses from them – with Spring
              Energy being the first to come to one of our run club events!
              Since then, we have had other reps from Hoka, Saucony and ON
              Running to name a few!
            </p>
          </div>
        </div>

        <div className="row py-4 mt-4 text-center">
          <div className="offset-lg-2 col-lg-8">
            <span className="history_milestone_pill">Community</span>
            <p className="mb-4">
              In the end, the most important key to our success is you. We are
              incredibly thankful for the continued support we receive from our
              community. Thank you all!
            </p>
            <img
              className="img-fluid history_photo d-block mx-auto"
              src="img/about-us/summer2022.png"
              alt="Summer 2022"
            />
          </div>
        </div>
      </div>
    </section>
  )
}

export default History
